export const drills = {
  pass: {
    name: 'Fire extinguisher',
    subtitle: 'PASS method',
    intro: 'Respond to a simulated incident in the assembly cell. Raise the alarm, assess the scene, and practice the PASS technique.',
    duration: '3–5 min',
    icon: 'fire-extinguisher',
  },
  evac: {
    name: 'Emergency evacuation',
    subtitle: 'Exit and muster',
    intro: 'Smoke is spreading in the assembly cell. Raise the alarm, select evacuation, and follow the marked route to Exit A.',
    duration: '2–3 min',
    icon: 'door-open',
  },
};

export const steps = {
  alarm: { title: 'Raise the alarm', station: 'alarm', action: 'Go to alarm station', description: 'Alert people nearby, activate the site alarm and have emergency services called according to your site procedure.' },
  assess: { title: 'Assess the scene' },
  extinguisher: { title: 'Collect the extinguisher', station: 'extinguisher', action: 'Go to extinguisher', description: 'This scenario involves a small Class A fire in cardboard packaging. Select the marked ABC extinguisher, which is rated for Class A material.' },
  pass: { title: 'Practice the PASS method', station: 'fire', action: 'Go to practice position', description: 'Keep a clear exit behind you. In real training, start at the distance specified on the extinguisher label.' },
  exit: { title: 'Evacuate to Exit A', station: 'exit', action: 'Follow evacuation route' },
};

export const passSteps = [
  { letter: 'P', label: 'Pull', action: 'Pull the pin', detail: 'Pull the safety pin to unlock the extinguisher.' },
  { letter: 'A', label: 'Aim', action: 'Aim at the base', detail: 'Direct the nozzle at the base of the fire.' },
  { letter: 'S', label: 'Squeeze', action: 'Squeeze the handle', detail: 'Squeeze the operating handle and keep the nozzle aimed at the base.' },
  { letter: 'S', label: 'Sweep', action: 'Sweep side to side', detail: 'Sweep across the base. When the fire is out, back away toward the exit and watch for re-ignition.' },
];

export const fireSources = {
  osha: 'https://www.osha.gov/etools/evacuation-plans-procedures/eap/fight-or-flee',
  usfa: 'https://www.usfa.fema.gov/prevention/home-fires/prepare-for-fire/fire-extinguishers/',
};
