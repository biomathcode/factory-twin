import factory from 'lucide/icons/factory.svg?raw';
import layers from 'lucide/icons/layers.svg?raw';
import hard_hat from 'lucide/icons/hard-hat.svg?raw';
import book_open from 'lucide/icons/book-open.svg?raw';
import map_pin from 'lucide/icons/map-pin.svg?raw';
import chevron_right from 'lucide/icons/chevron-right.svg?raw';
import box from 'lucide/icons/box.svg?raw';
import map from 'lucide/icons/map.svg?raw';
import plus from 'lucide/icons/plus.svg?raw';
import minus from 'lucide/icons/minus.svg?raw';
import focus from 'lucide/icons/focus.svg?raw';
import maximize from 'lucide/icons/maximize.svg?raw';
import minimize from 'lucide/icons/minimize.svg?raw';
import route from 'lucide/icons/route.svg?raw';
import sliders_horizontal from 'lucide/icons/sliders-horizontal.svg?raw';
import rotate_ccw from 'lucide/icons/rotate-ccw.svg?raw';
import x from 'lucide/icons/x.svg?raw';
import fire_extinguisher from 'lucide/icons/fire-extinguisher.svg?raw';
import door_open from 'lucide/icons/door-open.svg?raw';
import flame from 'lucide/icons/flame.svg?raw';
import boxes from 'lucide/icons/boxes.svg?raw';
import bot from 'lucide/icons/bot.svg?raw';
import workflow from 'lucide/icons/workflow.svg?raw';
import siren from 'lucide/icons/siren.svg?raw';
import clock from 'lucide/icons/clock.svg?raw';
import arrow_right from 'lucide/icons/arrow-right.svg?raw';
import play from 'lucide/icons/play.svg?raw';
import triangle_alert from 'lucide/icons/triangle-alert.svg?raw';
import check from 'lucide/icons/check.svg?raw';
import badge_check from 'lucide/icons/badge-check.svg?raw';
import circle_help from 'lucide/icons/circle-help.svg?raw';
import move from 'lucide/icons/move.svg?raw';
import info from 'lucide/icons/info.svg?raw';
import navigation from 'lucide/icons/navigation.svg?raw';
import clipboard_list from 'lucide/icons/clipboard-list.svg?raw';

const icons = {
  'factory': factory,
  'layers': layers,
  'hard-hat': hard_hat,
  'book-open': book_open,
  'map-pin': map_pin,
  'chevron-right': chevron_right,
  'box': box,
  'map': map,
  'plus': plus,
  'minus': minus,
  'focus': focus,
  'maximize': maximize,
  'minimize': minimize,
  'route': route,
  'sliders-horizontal': sliders_horizontal,
  'rotate-ccw': rotate_ccw,
  'x': x,
  'fire-extinguisher': fire_extinguisher,
  'door-open': door_open,
  'flame': flame,
  'boxes': boxes,
  'bot': bot,
  'workflow': workflow,
  'siren': siren,
  'clock': clock,
  'arrow-right': arrow_right,
  'play': play,
  'triangle-alert': triangle_alert,
  'check': check,
  'badge-check': badge_check,
  'circle-help': circle_help,
  'move': move,
  'info': info,
  'navigation': navigation,
  'clipboard-list': clipboard_list,
};

export const icon = (name) => icons[name]?.replace('<svg', '<svg aria-hidden="true" focusable="false"') ?? '';
