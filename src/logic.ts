import type { EntityAttributes, EntityState } from './types.ts';

const missingStates = new Set(['unknown', 'unavailable', '']);

export function available(state: EntityState | undefined): state is EntityState {
  return typeof state?.state === 'string' && !missingStates.has(state.state);
}

export function numberValue(value: unknown) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function duration(seconds: number | null) {
  if (seconds == null || seconds < 0) return '—';
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

export function microwaveDisplay(
  door: EntityState | undefined,
  machine: EntityState | undefined,
  finish: EntityState | undefined,
  now: number,
) {
  if (!available(door) || !['on', 'off'].includes(door.state)) return { text: 'Door unavailable' };
  if (door.state === 'on') return { text: 'Door open' };
  if (machine?.state === 'pause' || machine?.state === 'paused') return { text: 'Paused' };
  if (!['active', 'cooking', 'on'].includes(machine?.state ?? '')) return { text: 'Door closed' };
  const milliseconds = Date.parse(finish?.state ?? '') - now;
  if (!Number.isFinite(milliseconds) || milliseconds <= 0) return { text: '—:—', caption: 'Waiting for finish time' };
  return { text: duration(Math.ceil(milliseconds / 1000)), caption: 'Estimated time left', delay: milliseconds % 1000 || 1000 };
}

const fanSteps = new Map<number | null, number>([[100, 75], [75, 50], [50, 25], [25, 0]]);

export function nextFanSpeed(state: EntityState | undefined) {
  if (state?.state === 'off') return 100;
  if (state?.state !== 'on') return null;
  return fanSteps.get(numberValue(state.attributes?.percentage)) ?? null;
}

export function nextLampLevel(state: EntityState | undefined) {
  if (state?.state === 'off') return 'high';
  return ['low', 'high'].includes(state?.state ?? '') ? 'off' : null;
}

export function dualTemperature(value: unknown, unit: unknown) {
  const temp = numberValue(value);
  if (temp == null || (unit !== '°F' && unit !== '°C')) return '—';
  const fahrenheit = unit === '°F' ? temp : temp * 9 / 5 + 32;
  const celsius = unit === '°C' ? temp : (temp - 32) * 5 / 9;
  return `${Math.round(fahrenheit)}°F / ${Math.round(celsius)}°C`;
}

export function ovenTemperature(fahrenheit: unknown, unit: unknown, attributes?: EntityAttributes) {
  const f = numberValue(fahrenheit);
  if (f == null || (unit !== '°F' && unit !== '°C') || attributes?.temperature_unit !== unit) return null;
  const target = unit === '°C' ? (f - 32) * 5 / 9 : f;
  const minimum = numberValue(attributes.min_temp);
  const maximum = numberValue(attributes.max_temp);
  return minimum != null && maximum != null && target >= minimum - 0.05 && target <= maximum + 0.05 ? target : null;
}
