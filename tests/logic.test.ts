import assert from 'node:assert/strict';
import test from 'node:test';
import { available, numberValue, duration, microwaveDisplay, nextFanSpeed, nextLampLevel, dualTemperature, ovenTemperature } from '../src/logic.ts';
import type { EntityAttributes } from '../src/types.ts';

const state = (value: string, attributes: EntityAttributes = {}) => ({ state: value, attributes });

test('unavailable and blank readings stay distinct from a numeric zero', () => {
  assert.equal(available(state('unknown')), false);
  assert.equal(available(state('0')), true);
  for (const raw of [undefined, null, '', ' ', 'unknown', Infinity]) assert.equal(numberValue(raw), null);
  assert.equal(numberValue('0'), 0);
});

test('microwave estimates seconds, stops when the door opens and handles pause and stale data', () => {
  const finish = state(new Date(80_000).toISOString());
  assert.deepEqual(microwaveDisplay(state('off'), state('active'), finish, 0), { text: '01:20', caption: 'Estimated time left', delay: 1000 });
  assert.equal(microwaveDisplay(state('off'), state('active'), finish, 1100).text, '01:19');
  assert.equal(microwaveDisplay(state('on'), state('active'), finish, 1100).text, 'Door open');
  assert.equal(microwaveDisplay(state('off'), state('pause'), finish, 1100).text, 'Paused');
  assert.equal(microwaveDisplay(state('off'), state('idle'), finish, 1100).text, 'Door closed');
  assert.equal(microwaveDisplay(state('off'), state('active'), finish, 81_000).text, '—:—');
  assert.equal(microwaveDisplay(state('off'), state('active'), state('unknown'), 0).text, '—:—');
  assert.equal(duration(3662), '61:02');
});

test('four-speed vent descends to off and lamp toggles high or off', () => {
  assert.equal(nextFanSpeed(state('off', { percentage: 50 })), 100);
  for (const [current, target] of [[100, 75], [75, 50], [50, 25], [25, 0], [80, null]]) {
    assert.equal(nextFanSpeed(state('on', { percentage: current })), target);
  }
  assert.equal(nextFanSpeed(state('unavailable')), null);
  assert.equal(nextLampLevel(state('off')), 'high');
  assert.equal(nextLampLevel(state('low')), 'off');
  assert.equal(nextLampLevel(state('high')), 'off');
});

test('oven converts Fahrenheit inputs to Home Assistant units and enforces reported bounds', () => {
  const attributes = { temperature_unit: '°C', min_temp: 76.7, max_temp: 287.8 };
  assert.equal(dualTemperature(350, '°F'), '350°F / 177°C');
  assert.equal(dualTemperature(37.8, '°C'), '100°F / 38°C');
  assert.equal(dualTemperature(null, '°C'), '—');
  assert.equal(ovenTemperature('350', '°C', attributes), (350 - 32) * 5 / 9);
  assert.notEqual(ovenTemperature(170, '°C', attributes), null);
  assert.equal(ovenTemperature(169, '°C', attributes), null);
  assert.equal(ovenTemperature(551, '°C', attributes), null);
  assert.equal(ovenTemperature(350, '°F', attributes), null);
});
