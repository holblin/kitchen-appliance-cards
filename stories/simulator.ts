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
} | {
  toggle: readonly [off: string, on: string];
  toggleLabels?: readonly [off: string, on: string];
} | {
  min: number;
  max: number;
  slider?: { step?: number; format(value: string): string };
});
export type SimulatorGroup = { label: string; fields: Field[] };

export const simulatorParameters = { controls: { disable: true }, options: { showPanel: false } };

export const entityField = (label: string, id: string, options: Extract<Field, { options: unknown }>['options']): Field => ({
  label, options,
  read: (states) => states[id]?.state ?? '',
  write: (value, states) => ({ [id]: state(value, states[id]?.attributes) }),
});
export const entitySwitch = (label: string, id: string, toggle: readonly [string, string] = ['off', 'on'], toggleLabels?: readonly [string, string]): Field => ({
  label, toggle, toggleLabels,
  read: (states) => states[id]?.state ?? toggle[0],
  write: (value, states) => ({ [id]: state(value, states[id]?.attributes) }),
});
export const stateNumber = (label: string, id: string, min: number, max: number, slider?: { step?: number; format(value: string): string }): Field => ({
  label, min, max, slider,
  read: (states) => states[id]?.state ?? '',
  write: (value, states) => ({ [id]: state(value, states[id]?.attributes) }),
});

const lightLevels = ['off', 'low', 'high'] as const;
const percentage = (value: string) => value === '0' ? 'Off' : `${value}%`;

export const lampAndVent: SimulatorGroup = {
  label: 'Light and vent',
  fields: [
    {
      label: 'Work light level',
      min: 0, max: 100, slider: { step: 50, format: percentage },
      read: (states) => String(Math.max(0, lightLevels.findIndex((level) => level === states['select.work_light']?.state)) * 50),
      write: (value, states) => ({
        'select.work_light': state(lightLevels[Number(value) / 50], states['select.work_light']?.attributes),
      }),
    },
    {
      label: 'Vent speed',
      min: 0, max: 100, slider: { step: 25, format: percentage },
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
  heading.textContent = 'Appliance controls';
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
      const title = document.createElement('span');
      title.className = 'appliance-simulator__label';
      title.textContent = field.label;
      label.append(title);
      const readout = document.createElement('span');
      readout.className = 'appliance-simulator__value';
      readout.setAttribute('aria-hidden', 'true');
      let input: HTMLInputElement | HTMLSelectElement;
      if ('options' in field) {
        input = document.createElement('select');
        for (const option of field.options) {
          const [value, name] = typeof option === 'string' ? [option, option] : option;
          input.add(new Option(name, value));
        }
      } else {
        input = document.createElement('input');
        if ('toggle' in field) {
          input.type = 'checkbox';
          input.setAttribute('role', 'switch');
          label.classList.add('appliance-simulator__field--switch');
        } else {
          input.type = field.slider ? 'range' : 'number';
          input.required = !field.slider;
          input.min = String(field.min);
          input.max = String(field.max);
          input.step = String(field.slider?.step ?? 1);
        }
      }
      const sync = () => {
        const value = field.read(states);
        if (input instanceof HTMLInputElement && 'toggle' in field) {
          input.checked = value === field.toggle[1];
          const labels = field.toggleLabels ?? ['Off', 'On'];
          readout.textContent = labels[Number(input.checked)];
          return;
        }
        input.value = value;
        if ('slider' in field && field.slider) {
          readout.textContent = field.slider.format(input.value);
          input.setAttribute('aria-valuetext', readout.textContent);
        }
        if (input instanceof HTMLSelectElement && 'options' in field && field.isOptionDisabled) {
          for (const option of input.options) option.disabled = field.isOptionDisabled(option.value, states);
        }
      };
      sync();
      subscribe(sync);
      input.addEventListener(input instanceof HTMLInputElement && input.type === 'range' ? 'input' : 'change', () => {
        const value = input instanceof HTMLInputElement && 'toggle' in field ? field.toggle[Number(input.checked)] : input.value;
        if (input.checkValidity()) update(field.write(value, states));
        else input.reportValidity();
      });
      label.append(input);
      if ('toggle' in field || ('slider' in field && field.slider)) label.append(readout);
      groupElement.append(label);
    }
    controls.append(groupElement);
  }
  preview.querySelector('.appliance-preview__activity')?.before(controls);
  return preview;
}

export function fahrenheitField(label: string, id: string, attribute: 'current_temperature' | 'temperature', unit: '°F' | '°C'): Field {
  return {
    label, min: 32, max: 550, slider: { format: (value) => `${value}°F` },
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
