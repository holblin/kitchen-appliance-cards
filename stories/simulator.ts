import { dualTemperature, numberValue } from '../src/logic.ts';
import type { ApplianceTag, EntityState, HomeAssistant } from '../src/types.ts';
import { mountAppliance, state } from './fixture.ts';
import type { ApplianceArgs } from './fixture.ts';

type States = HomeAssistant['states'];
type Field = {
  label: string;
  read(states: States): string;
  write(value: string, states: States): Record<string, EntityState>;
} & ({
  options: readonly (string | readonly [string, string])[];
  isOptionDisabled?: (value: string, states: States) => boolean;
} | { min: number; max: number });
export type SimulatorGroup = { label: string; fields: Field[] };

export const simulatorParameters = { controls: { disable: true } };

export const onOff = [['off', 'Off'], ['on', 'On']] as const;
export const entityField = (label: string, id: string, options: Extract<Field, { options: unknown }>['options']): Field => ({
  label, options,
  read: (states) => states[id]?.state ?? '',
  write: (value, states) => ({ [id]: state(value, states[id]?.attributes) }),
});
export const stateNumber = (label: string, id: string, min: number, max: number): Field => ({
  label, min, max,
  read: (states) => states[id]?.state ?? '',
  write: (value, states) => ({ [id]: state(value, states[id]?.attributes) }),
});

export const lampAndVent: SimulatorGroup = {
  label: 'Light and vent',
  fields: [
    entityField('Work light level', 'select.work_light', [['off', 'Off'], ['low', '50%'], ['high', '100%']]),
    {
      label: 'Vent speed',
      options: [['0', 'Off'], ['25', '25%'], ['50', '50%'], ['75', '75%'], ['100', '100%']],
      read: (states) => String(states['fan.vent']?.attributes?.percentage ?? 0),
      write: (value) => ({ 'fan.vent': state(value === '0' ? 'off' : 'on', { percentage: Number(value) }) }),
    },
  ],
};

type Options = NonNullable<Parameters<typeof mountAppliance>[2]>;

export function simulate(tag: ApplianceTag, args: ApplianceArgs, groups: SimulatorGroup[], detailNames: Record<string, string>, options: Options = {}) {
  const { preview, states, update, subscribe } = mountAppliance(tag, args, {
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

  const controls = document.createElement('section');
  controls.className = 'appliance-simulator';
  const heading = document.createElement('h3');
  heading.textContent = 'Simulate appliance state';
  controls.append(heading);
  for (const group of groups) {
    const groupElement = document.createElement('fieldset');
    groupElement.className = 'appliance-simulator__group';
    const legend = document.createElement('legend');
    legend.textContent = group.label;
    groupElement.append(legend);
    for (const field of group.fields) {
      const label = document.createElement('label');
      label.className = 'appliance-simulator__field';
      label.textContent = field.label;
      let input: HTMLInputElement | HTMLSelectElement;
      if ('options' in field) {
        input = document.createElement('select');
        for (const option of field.options) {
          const [value, name] = typeof option === 'string' ? [option, option] : option;
          input.add(new Option(name, value));
        }
      } else {
        input = document.createElement('input');
        input.type = 'number';
        input.required = true;
        input.min = String(field.min);
        input.max = String(field.max);
      }
      const sync = () => {
        input.value = field.read(states);
        if (input instanceof HTMLSelectElement && 'options' in field && field.isOptionDisabled) {
          for (const option of input.options) option.disabled = field.isOptionDisabled(option.value, states);
        }
      };
      sync();
      subscribe(sync);
      input.addEventListener('change', () => {
        if (input.checkValidity()) update(field.write(input.value, states));
        else input.reportValidity();
      });
      label.append(input);
      groupElement.append(label);
    }
    controls.append(groupElement);
  }
  preview.append(controls);
  return preview;
}

export function fahrenheitField(label: string, id: string, attribute: 'current_temperature' | 'temperature'): Field {
  return {
    label, min: 32, max: 550,
    read(states) {
      const temperature = numberValue(states[id]?.attributes?.[attribute]);
      return temperature == null ? '' : String(Math.round(temperature * 9 / 5 + 32));
    },
    write(value, states) {
      return { [id]: state(states[id]?.state ?? 'off', { ...states[id]?.attributes, [attribute]: (Number(value) - 32) * 5 / 9 }) };
    },
  };
}
