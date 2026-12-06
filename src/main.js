import { drills, fireSources, passSteps, steps } from './content.js';
import { equipment, stations } from './floor-plan.js';
import { icon } from './icons.js';
import { buildNavigation } from './navigation.js';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const training = $('#training-content');
const viewport = $('#viewport');
const dialog = $('#reference-dialog');
const meter = $('#meter');
const drillOrder = ['alarm', 'assess', 'extinguisher', 'pass', 'exit'];
let scene;
let getPath;
let scenario = 'pass';
let session;
let view = 'orbit';
let selectedEquipment;
let dialogTrigger;
let loadedAssets = 0;
let completed = new Set();
try {
  completed = new Set(Object.keys(drills).filter((id) => localStorage.getItem(`factory-twin:${id}`) === 'complete'));
} catch {
  // The current session remains playable with browser storage disabled.
}

const htmlButton = (action, label, glyph = 'arrow-right', className = 'primary') =>
  `<button type="button" class="button ${className}" data-action="${action}">${icon(glyph)}<span>${label}</span></button>`;

function setProgress(value, max, message) {
  $('#progress-fraction').textContent = `${value} / ${max} steps`;
  meter.setAttribute('aria-valuenow', value);
  meter.setAttribute('aria-valuemax', max);
  meter.firstElementChild.style.width = `${100 * value / max}%`;
  $('#progress-caption').textContent = message;
}

function render(focus = false) {
  const drill = drills[scenario];
  if (!session) {
    training.innerHTML = `
      <div class="training-body">
        <div class="drill-intro">
          <div class="drill-icon">${icon(drill.icon)}</div>
          <div><span class="module-label">FIRE SAFETY MODULE ${scenario === 'pass' ? '01' : '02'}</span><h3>${drill.name}</h3></div>
        </div>
        <p class="drill-description">${drill.intro}</p>
        <div class="drill-facts"><span>${icon('clock')}${drill.duration}</span><span>${icon('clipboard-list')}${drill.subtitle}</span></div>
        <div class="pass-preview" aria-label="${scenario === 'pass' ? 'PASS steps' : 'Evacuation steps'}">
          ${(scenario === 'pass' ? passSteps : [
            { letter: '1', label: 'Alert' }, { letter: '2', label: 'Assess' }, { letter: '3', label: 'Exit' },
          ]).map(({ letter, label }) => `<span><b>${letter}</b><small>${label}</small></span>`).join('')}
        </div>
        ${htmlButton('start', 'Start simulation', 'play')}
        <button type="button" class="next-drill" data-action="switch">
          <span class="next-icon">${icon(scenario === 'pass' ? 'door-open' : 'fire-extinguisher')}</span>
          <span><small>ALSO AVAILABLE</small><strong>${drills[scenario === 'pass' ? 'evac' : 'pass'].name}</strong></span>
          ${icon('chevron-right')}
        </button>
      </div>`;
    setProgress(0, scenario === 'pass' ? 5 : 3, completed.has(scenario) ? 'Previously completed on this device.' : 'Start a simulation to track your progress.');
  } else {
    const current = session.order[session.index];
    const step = steps[current];
    const total = session.order.length;
    if (!step) {
      const result = session.suppressed ? 'You raised the alarm, rehearsed PASS, and reached Exit A.' : 'You raised the alarm and reached Exit A. Report to the designated assembly point and wait for instructions.';
      training.innerHTML = `<div class="training-body active-body">
        <div class="result-icon">${icon('badge-check')}</div>
        <h3 tabindex="-1">Simulation complete</h3>
        <p class="drill-description">${result}</p>
        ${htmlButton('restart', 'Return to simulations', 'rotate-ccw')}
        </div>`;
      setProgress(total, total, 'Drill complete');
    } else {
      let instructions = step.description ?? '';
      let actions = '';
      if (current === 'assess') {
        instructions = scenario === 'pass'
          ? 'A small cardboard fire is contained in the assembly cell. The alarm is raised, the air is safe, and your exit path is clear. You are trained and authorised to use the correct extinguisher.'
          : 'Smoke is spreading beyond the assembly cell. A clear route to Exit A is still available. Decide how to respond.';
        actions = `<div class="action-stack">${htmlButton('evacuate', 'Evacuate now', 'door-open')}${htmlButton('continue', 'Use an extinguisher', 'fire-extinguisher', 'secondary')}</div>`;
      } else if (session.moving) {
        actions = '<p class="walking" role="status">Following the marked route…</p>';
      } else if (!session.arrived) {
        if (current === 'exit') instructions = session.suppressed
          ? 'Back away, watch for re-ignition and follow the marked route to Exit A.'
          : 'Leave by the clear exit route and report to the designated assembly point. Wait there for further instructions.';
        actions = htmlButton('walk', step.action, 'navigation');
      } else if (current === 'pass') {
        const practice = passSteps[session.passIndex];
        instructions = practice.detail;
        actions = `<div class="pass-preview active-pass" aria-label="PASS steps">${passSteps.map(({ letter, label }, index) =>
          `<span class="${index <= session.passIndex ? 'current' : ''}"><b>${index < session.passIndex ? icon('check') : letter}</b><small>${label}</small></span>`).join('')}</div>
          ${htmlButton('practice', practice.action, 'fire-extinguisher')}`;
      } else {
        const interact = {
          alarm: ['Activate alarm', 'siren'],
          extinguisher: ['Take the ABC extinguisher', 'fire-extinguisher'],
          exit: ['Confirm arrival at Exit A', 'check'],
        }[current];
        actions = htmlButton('interact', ...interact);
      }
      training.innerHTML = `<div class="training-body active-body">
        <div class="session-heading"><span class="module-label">STEP ${session.index + 1} OF ${total}</span><button type="button" class="text-button" data-action="restart">${icon('x')} End drill</button></div>
        <h3 tabindex="-1">${step.title}</h3>
        <p class="drill-description">${instructions}</p>
        ${session.message ? `<p class="decision-feedback" role="status">${icon('triangle-alert')}${session.message}</p>` : ''}
        ${actions}
        <ol class="step-list" aria-label="Drill steps">${session.order.map((key, index) => `<li ${index === session.index ? 'aria-current="step"' : ''}><span>${index < session.index ? icon('check') : index + 1}</span>${steps[key].title}</li>`).join('')}</ol>
      </div>`;
      setProgress(session.index, total, step.title);
    }
  }
  if (focus) training.querySelector('h3[tabindex], [data-action="start"]')?.focus({ preventScroll: true });
}

function reset() {
  session = undefined;
  scene?.stop();
  scene?.highlight('');
  scene?.incident('off');
  render(true);
}

function highlight() {
  scene?.highlight(steps[session.order[session.index]]?.station ?? '');
}

function advance() {
  session.index += 1;
  session.arrived = false;
  session.message = '';
  highlight();
  if (session.index === session.order.length) {
    if (session.suppressed || scenario === 'evac') {
      completed.add(scenario);
      try { localStorage.setItem(`factory-twin:${scenario}`, 'complete'); } catch {}
    }
    scene?.incident('off');
  }
  render(true);
}

training.addEventListener('click', async (event) => {
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (action === 'switch') {
    scenario = scenario === 'pass' ? 'evac' : 'pass';
    render(true);
    return;
  }
  if (action === 'start') {
    session = {
      index: 0, order: scenario === 'pass' ? [...drillOrder] : ['alarm', 'assess', 'exit'],
      at: stations.start.position, passIndex: 0, arrived: false, moving: false, message: '', suppressed: false,
    };
    scene?.start();
    scene?.incident(scenario === 'pass' ? 'small' : 'spreading');
    highlight();
    render(true);
    return;
  }
  if (action === 'restart') {
    reset();
    return;
  }
  if (!session || session.moving) return;
  const current = session.order[session.index];
  if (action === 'walk') {
    const active = session;
    const station = steps[current].station;
    const path = getPath?.(session.at, station);
    if (!path) {
      session.message = 'The route is unavailable. Reload the page and start the drill again.';
      render(true);
      return;
    }
    session.moving = true;
    render();
    const arrived = scene ? await scene.travel(path) : true;
    if (session !== active || !arrived) return;
    session.at = path.at(-1);
    session.moving = false;
    session.arrived = true;
    session.message = '';
    render(true);
  }
  if (action === 'continue') {
    if (scenario === 'evac') {
      session.message = 'Spreading smoke makes it unsafe to use a portable extinguisher. Evacuate now.';
      render(true);
    } else {
      advance();
    }
  }
  if (action === 'evacuate') {
    session.order = ['alarm', 'assess', 'exit'];
    advance();
  }
  if (action === 'practice') {
    session.passIndex += 1;
    if (session.passIndex === passSteps.length) {
      session.suppressed = true;
      scene?.incident('off');
      advance();
    } else {
      render(true);
    }
  }
  if (action === 'interact') advance();
});

function setView(next) {
  view = next;
  selectedEquipment = undefined;
  $$('[data-view]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.view === next)));
  $$('[data-equipment]').forEach((button) => button.setAttribute('aria-pressed', 'false'));
  scene?.view(view);
}

function inspect(id, fromCard) {
  const item = equipment.find((entry) => entry.id === id);
  if (!scene || !item) return;
  if (selectedEquipment === id) {
    setView(view);
    return;
  }
  selectedEquipment = id;
  $$('[data-equipment]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.equipment === id)));
  scene.focus(item);
  if (fromCard) viewport.scrollIntoView({ block: 'nearest' });
}

$('#equipment-list').innerHTML = equipment.map((item) => `<button type="button" class="equipment-card" data-equipment="${item.id}" aria-pressed="false">
  <span class="equipment-icon">${icon(item.icon)}</span><span><small>${item.code} / ${item.zone}</small><strong>${item.name}</strong></span>${icon('chevron-right')}</button>`).join('');

$('#pins').innerHTML = [
  ...equipment.map((item) => `<button class="model-pin" type="button" data-pin="${item.id}" aria-label="Inspect ${item.name}" title="${item.name}" hidden>${icon(item.icon)}<span>${item.zone}</span></button>`),
  ...Object.entries(stations).map(([id, station]) => `<span class="model-pin station-pin ${id === 'exit' ? 'exit-pin' : ''}" data-pin="${id}" hidden>${icon(station.icon)}<span>${station.label}</span></span>`),
].join('');

$$('[data-icon]').forEach((element) => { element.innerHTML = icon(element.dataset.icon); });
$$('[data-equipment]').forEach((button) => button.addEventListener('click', () => inspect(button.dataset.equipment, true)));
$$('button[data-pin]').forEach((button) => button.addEventListener('click', () => inspect(button.dataset.pin, false)));
$$('[data-view]').forEach((button) => button.addEventListener('click', () => setView(button.dataset.view)));
$('#reset-view').addEventListener('click', () => { setView('orbit'); viewport.scrollIntoView({ block: 'nearest' }); });
$('#route-toggle').addEventListener('click', (event) => {
  const button = event.currentTarget;
  const enable = button.getAttribute('aria-pressed') !== 'true';
  button.setAttribute('aria-pressed', String(enable));
  scene?.routeVisible(enable);
});
$('#quality-toggle').addEventListener('click', (event) => {
  const button = event.currentTarget;
  const economy = button.getAttribute('aria-pressed') !== 'true';
  button.setAttribute('aria-pressed', String(economy));
  $('#quality-label').textContent = economy ? 'Eco quality' : 'Auto quality';
  scene?.quality(economy ? 'economy' : 'auto');
});
const fullscreen = $('[data-camera="fullscreen"]');
if (!document.fullscreenEnabled) fullscreen.hidden = true;
$$('[data-camera]').forEach((button) => button.addEventListener('click', async () => {
  const action = button.dataset.camera;
  if (action === 'in' || action === 'out') scene?.zoom(action === 'in' ? 1.24 : 1 / 1.24);
  if (action === 'reset') setView(view);
  if (action === 'fullscreen') {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await viewport.requestFullscreen();
    } catch {
      $('#view-state').textContent = 'Fullscreen is unavailable';
    }
  }
}));
document.addEventListener('fullscreenchange', () => {
  fullscreen.setAttribute('aria-pressed', String(Boolean(document.fullscreenElement)));
  fullscreen.firstElementChild.innerHTML = icon(document.fullscreenElement ? 'minimize' : 'maximize');
});

function openReference(which, trigger) {
  dialogTrigger = trigger;
  $('#dialog-title').textContent = which === 'guide' ? 'Fire safety guide' : 'Model credits';
  $('#dialog-content').innerHTML = which === 'guide' ? `
    <p>Follow your site emergency action plan. Raise the alarm, alert others and have emergency services called.</p>
    <h3>Decide whether to evacuate</h3>
    <p>Only attempt to extinguish a small, contained fire if you are trained and authorised, have the correct extinguisher, can breathe safely and have a clear exit behind you. If any of those conditions are missing, evacuate.</p>
    <h3>Use the PASS technique</h3>
    <ol class="guide-pass">${passSteps.map(({ label, detail }) => `<li><strong>${label}</strong> ${detail}</li>`).join('')}</ol>
    <p>If the fire spreads, the extinguisher empties or your escape route is threatened, leave immediately. Report to your designated assembly point and follow site instructions.</p>
    <p class="guide-note">Use this simulation to rehearse the decisions and sequence. Follow your employer’s site-specific training and the extinguisher label in practice.</p>
    <div class="guide-links"><a href="${fireSources.osha}" target="_blank" rel="noreferrer">OSHA fight-or-flee guidance</a><a href="${fireSources.usfa}" target="_blank" rel="noreferrer">U.S. Fire Administration guide</a></div>` : `
    <p>The source models below are distributed here as resized, simplified and compressed derivatives under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>.</p>
    <ul class="guide-links credits-list">
    <li><a href="https://sketchfab.com/3d-models/factory-industrial-installation-75d740943eee423c859e043a047ecfae">Factory, industrial installation</a> by Metazeon</li>
    <li><a href="https://sketchfab.com/3d-models/factory-conveyer-9d847828d58d4fdaa4a94f9f02f53216">Factory Conveyer</a> by Vova Truskov</li>
    <li><a href="https://sketchfab.com/3d-models/factory-robot-1ac1b7a4e6b3468696dfaf3484cc1180">Factory Robot</a> by Anch0r</li>
    <li><a href="https://sketchfab.com/3d-models/factory-props-ee08d29bc6cd411e845e50903e4060ca">Factory Props</a> by Thomas_Crozelon</li>
    </ul>`;
  dialog.showModal();
}
$('#guide-top').addEventListener('click', (event) => openReference('guide', event.currentTarget));
$('#credits').addEventListener('click', (event) => openReference('credits', event.currentTarget));
$('#close-dialog').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => dialogTrigger?.focus());
$$('[data-tab]').forEach((button) => button.addEventListener('click', () => {
  if (button.dataset.tab === 'guide') openReference('guide', button);
  else {
    $$('[data-tab]').forEach((tab) => tab.removeAttribute('aria-current'));
    button.setAttribute('aria-current', 'page');
    if (button.dataset.tab === 'training') {
      $('#training-title').focus({ preventScroll: true });
      $('#training').scrollIntoView({ block: 'nearest' });
    } else {
      $('.intro').scrollIntoView({ block: 'start' });
    }
  }
}));

render();
getPath = buildNavigation();
try {
  const { createFactoryScene } = await import('./scene.js');
  scene = await createFactoryScene(viewport, (success, settled, total) => {
    loadedAssets += Number(success);
    if (settled === total) {
      $('#view-state').textContent = loadedAssets === total ? 'Model ready' : 'Some equipment is simplified';
      $('.view-state').classList.add('ready');
    }
  });
  scene.view(view);
  if ($('#quality-toggle').getAttribute('aria-pressed') === 'true') scene.quality('economy');
  scene.routeVisible($('#route-toggle').getAttribute('aria-pressed') === 'true');
  if (session) {
    scene.start();
    scene.incident(session.suppressed ? 'off' : scenario === 'pass' ? 'small' : 'spreading');
    highlight();
  }
} catch (error) {
  console.error(error);
  $('#view-state').textContent = '3D unavailable';
  $('#canvas-error').hidden = false;
  $$('.view-tools button, [data-view], #reset-view, [data-equipment], .scene-options button').forEach((button) => { button.disabled = true; });
}
