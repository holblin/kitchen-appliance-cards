import { useArgs, useRef } from 'storybook/preview-api';
import { dualTemperature, numberValue } from '../src/logic.ts';
import type { ApplianceTag, EntityState, HomeAssistant } from '../src/types.ts';
import { mountAppliance, state } from './fixture.ts';
import type { ApplianceArgs } from './fixture.ts';

type States = HomeAssistant['states'];
type ControlValue = string | number | boolean;
type Field = {
  label: string;
  description?: string;
  if?: { arg: string; truthy: boolean };
  read(states: States): string;
  write(value: string, states: States): Record<string, EntityState>;
} & ({
  options: readonly (string | readonly [string, string])[];
  isOptionDisabled?: (value: string, states: States) => boolean;
} | {
  toggle: readonly [off: string, on: string];
} | {
  min: number;
  max: number;
  sliderStep?: number;
});
export type SimulatorGroup = { label: string; fields: Field[] };

export const diagnosticParameters = { controls: { disable: true }, options: { showPanel: false } };

export const entityField = (label: string, id: string, options: Extract<Field, { options: unknown }>['options']): Field => ({
  label, options,
  read: (states) => states[id]?.state ?? '',
  write: (value, states) => ({ [id]: state(value, states[id]?.attributes) }),
});
export const entitySwitch = (label: string, id: string, toggle: readonly [string, string] = ['off', 'on']): Field => ({
  label, toggle,
  read: (states) => states[id]?.state ?? toggle[0],
  write: (value, states) => ({ [id]: state(value, states[id]?.attributes) }),
});
export const stateNumber = (label: string, id: string, min: number, max: number, sliderStep?: number): Field => ({
  label, min, max, sliderStep,
  read: (states) => states[id]?.state ?? '',
  write: (value, states) => ({ [id]: state(value, states[id]?.attributes) }),
});

const lightLevels = ['off', 'low', 'high'] as const;

export const lampAndVent: SimulatorGroup = {
  label: 'Light and vent',
  fields: [
    {
      label: 'Work light level (%)',
      min: 0, max: 100, sliderStep: 50,
      read: (states) => String(Math.max(0, lightLevels.findIndex((level) => level === states['select.work_light']?.state)) * 50),
      write: (value, states) => ({
        'select.work_light': state(lightLevels[Number(value) / 50], states['select.work_light']?.attributes),
      }),
    },
    {
      label: 'Vent speed (%)',
      min: 0, max: 100, sliderStep: 25,
      read: (states) => String(states['fan.vent']?.attributes?.percentage ?? 0),
      write: (value) => ({ 'fan.vent': state(value === '0' ? 'off' : 'on', { percentage: Number(value) }) }),
    },
  ],
};

type Options = NonNullable<Parameters<typeof mountAppliance>[2]>;

function readValue(field: Field, states: States): ControlValue {
  const value = field.read(states);
  if ('toggle' in field) return value === field.toggle[1];
  if ('min' in field) return Number(value);
  return value;
}

function writeValue(field: Field, value: ControlValue, states: States) {
  if ('toggle' in field) return field.write(field.toggle[Number(value === true)], states);
  if ('options' in field) {
    if (field.isOptionDisabled?.(String(value), states)) return {};
    return field.write(String(value), states);
  }
  const step = field.sliderStep ?? 1;
  const clamped = Math.min(field.max, Math.max(field.min, Number(value)));
  if (!Number.isFinite(clamped)) return {};
  return field.write(String(field.min + Math.round((clamped - field.min) / step) * step), states);
}

function control(field: Field, category: string) {
  const info = { name: field.label, description: field.description, if: field.if, table: { category } };
  if ('toggle' in field) return { ...info, control: 'boolean' as const };
  if ('options' in field) {
    const entries = field.options.map((option) => typeof option === 'string' ? [option, option] : option);
    return { ...info, options: entries.map(([value]) => value), control: { type: 'select' as const, labels: Object.fromEntries(entries) } };
  }
  return { ...info, control: { type: field.sliderStep ? 'range' as const : 'number' as const, min: field.min, max: field.max, step: field.sliderStep ?? 1 } };
}

export function simulatorStory<T extends ApplianceArgs>(
  tag: ApplianceTag,
  seed: T,
  groups: SimulatorGroup[],
  detailNames: Record<string, string>,
  options: Options = {},
  prepare: (args: T) => T = (args) => args,
) {
  const fields = groups.flatMap(({ label, fields }) => fields.map((field) => ({
    key: field.label.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-').replace(/-$/, ''),
    field,
    control: control(field, label),
  })));
  const initialStates = prepare(seed).entities;
  const defaults = Object.fromEntries(fields.map(({ key, field }) => [key, readValue(field, initialStates)]));
  const initial = { ...seed, ...defaults };

  return {
    args: initial,
    argTypes: {
      ...Object.fromEntries(Object.keys(seed).map((key) => [key, { table: { disable: true } }])),
      ...Object.fromEntries(fields.map(({ key, control }) => [key, control])),
    },
    parameters: { controls: { include: fields.map(({ key }) => key) }, options: { showPanel: true } },
    render() {
      const [args, updateArgs] = useArgs<Record<string, ControlValue>>();
      const session = useRef<{ appliance: ReturnType<typeof mountAppliance>; applied: Record<string, ControlValue> } | null>(null);
      if (!session.current) {
        const appliance = mountAppliance(tag, prepare(seed), {
          ...options,
          describe: {
            action(service, data) {
              switch (service) {
                case 'set_percentage': return data.percentage === 0 ? 'Vent turned off.' : `Vent set to ${data.percentage}%.`;
                case 'select_option': return ['off', 'Off'].includes(String(data.option)) ? 'Light turned off.' : 'Light turned on.';
                case 'press': return 'Microwave stopped.';
                case 'set_temperature': return `Oven target set to ${dualTemperature(data.temperature, options.unit)}.`;
                case 'set_operation_mode': return data.operation_mode === 'off' ? 'Oven turned off.' : `Oven switched to ${data.operation_mode}.`;
                default: return 'Appliance setting changed.';
              }
            },
            details(id, current) {
              return `${detailNames[id] ?? 'Appliance setting'} · ${current[id]?.state ?? 'Unavailable'}`;
            },
          },
        });
        const applied = { ...defaults };
        session.current = { appliance, applied };
        appliance.subscribe((before) => {
          const changes = Object.fromEntries(fields.flatMap(({ key, field }) => {
            const value = readValue(field, appliance.states);
            return value === readValue(field, before) ? [] : [[key, value]];
          }));
          if (Object.keys(changes).length) {
            Object.assign(applied, changes);
            updateArgs(changes);
          }
        });
      }

      const { appliance, applied } = session.current;
      const next = { ...appliance.states };
      const updates: Record<string, EntityState> = {};
      const edited = new Set<string>();
      for (const { key, field } of fields) {
        const value = args[key] ?? defaults[key];
        if (value === applied[key]) continue;
        applied[key] = value;
        edited.add(key);
        const changes = writeValue(field, value, next);
        Object.assign(next, changes);
        Object.assign(updates, changes);
      }
      if (edited.size) {
        const changes = Object.fromEntries(fields.flatMap(({ key, field }) => {
          const value = readValue(field, next);
          return (edited.has(key) || value !== readValue(field, appliance.states)) && value !== applied[key] ? [[key, value]] : [];
        }));
        appliance.update(updates);
        if (Object.keys(changes).length) {
          Object.assign(applied, changes);
          queueMicrotask(() => updateArgs(changes));
        }
      }
      return appliance.preview;
    },
  };
}

export function fahrenheitField(label: string, id: string, attribute: 'current_temperature' | 'temperature', unit: '°F' | '°C'): Field {
  return {
    label, min: 32, max: 550, sliderStep: 1,
    read(states) {
      const temperature = numberValue(states[id]?.attributes?.[attribute]);
      return temperature == null ? '' : String(Math.round(unit === '°C' ? temperature * 9 / 5 + 32 : temperature));
    },
    write(value, states) {
      const temperature = unit === '°C' ? (Number(value) - 32) * 5 / 9 : Number(value);
      return { [id]: state(states[id]?.state ?? 'off', { ...states[id]?.attributes, [attribute]: temperature }) };
    },
  };
}
