const missingStates = new Set(['unknown', 'unavailable', '']);

export function available(state) {
  return typeof state?.state === 'string' && !missingStates.has(state.state);
}

export function numberValue(value) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function duration(seconds) {
  if (seconds == null || seconds < 0) return '—';
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

export function microwaveDisplay(door, machine, finish, now) {
  if (!available(door) || !['on', 'off'].includes(door.state)) return { text: 'Door unavailable' };
  if (door.state === 'on') return { text: 'Door open' };
  if (machine?.state === 'pause' || machine?.state === 'paused') return { text: 'Paused' };
  if (!['active', 'cooking', 'on'].includes(machine?.state)) return { text: 'Door closed' };
  const milliseconds = Date.parse(finish?.state) - now;
  if (!Number.isFinite(milliseconds) || milliseconds <= 0) return { text: '—:—', caption: 'Waiting for finish time' };
  return { text: duration(Math.ceil(milliseconds / 1000)), caption: 'Estimated time left', delay: milliseconds % 1000 || 1000 };
}

export function nextFanSpeed(state) {
  if (state?.state === 'off') return 100;
  if (state?.state !== 'on') return null;
  return new Map([[100, 75], [75, 50], [50, 25], [25, 0]]).get(numberValue(state.attributes?.percentage)) ?? null;
}

export function nextLampLevel(state) {
  if (state?.state === 'off') return 'high';
  return ['low', 'high'].includes(state?.state) ? 'off' : null;
}

export function dualTemperature(value, unit) {
  const temp = numberValue(value);
  if (temp == null || !['°F', '°C'].includes(unit)) return '—';
  const fahrenheit = unit === '°F' ? temp : temp * 9 / 5 + 32;
  const celsius = unit === '°C' ? temp : (temp - 32) * 5 / 9;
  return `${Math.round(fahrenheit)}°F / ${Math.round(celsius)}°C`;
}

export function ovenTemperature(fahrenheit, unit, attributes) {
  const f = numberValue(fahrenheit);
  if (f == null || !['°F', '°C'].includes(unit) || attributes?.temperature_unit !== unit) return null;
  const target = unit === '°C' ? (f - 32) * 5 / 9 : f;
  const minimum = numberValue(attributes.min_temp);
  const maximum = numberValue(attributes.max_temp);
  return minimum != null && maximum != null && target >= minimum - 0.05 && target <= maximum + 0.05 ? target : null;
}
