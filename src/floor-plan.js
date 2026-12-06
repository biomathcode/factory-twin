export const floor = { width: 30, depth: 22 };

export const equipment = [
  { id: 'installation', name: 'Industrial installation', code: 'EQ-01', zone: 'Utilities', x: -8, z: -5.2, width: 10, depth: 7.4, angle: 0, color: '#3f7084', icon: 'factory' },
  { id: 'conveyor', name: 'Conveyor line', code: 'EQ-02', zone: 'Production', x: 5.4, z: -5.3, width: 9.8, depth: 3.4, angle: 0, color: '#527684', icon: 'workflow' },
  { id: 'robot', name: 'Robotic cell', code: 'EQ-03', zone: 'Assembly', x: 8, z: 2.1, width: 4.8, depth: 4.6, angle: 0, color: '#bd6b37', icon: 'bot' },
  { id: 'crates', name: 'Staging area', code: 'EQ-04', zone: 'Logistics', x: -7, z: 5, width: 4.4, depth: 3, angle: 0, color: '#a58a63', icon: 'boxes' },
];

export const secondary = [
  { id: 'locker', x: -13.9, z: 2.2, width: 1.4, depth: 2.2, angle: Math.PI / 2, color: '#456175' },
  { id: 'forklift', x: -10.8, z: 7.7, width: 3, depth: 3.7, angle: 0, color: '#bb7c35' },
];

export const stations = {
  start: { position: [-.8, 0, 8.8], label: 'Start position', icon: 'map-pin' },
  alarm: { position: [-1.3, 0, -8.4], label: 'Alarm station', icon: 'siren' },
  extinguisher: { position: [-12.2, 0, 2.2], label: 'Extinguisher station', icon: 'fire-extinguisher' },
  fire: { position: [4, 0, 4.7], label: 'Practice position', icon: 'flame' },
  exit: { position: [13, 0, 8.8], label: 'Exit A', icon: 'door-open' },
};

export const obstacles = [...equipment, ...secondary];
