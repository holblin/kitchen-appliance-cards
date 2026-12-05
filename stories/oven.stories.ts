import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { applianceFixture, commonControls, desktopViewport, integrationParameters, mobileViewport, state } from './fixture.ts';
import type { ApplianceArgs } from './fixture.ts';
import { entityField, entitySwitch, fahrenheitField, simulate, simulatorParameters, stateNumber } from './simulator.ts';

interface OvenArgs extends ApplianceArgs {
  homeAssistantUnit: '°F' | '°C';
}

const ovenAttributes = {
  current_temperature: 165, temperature: 176.7, temperature_unit: '°C',
  operation_mode: 'Bake', min_temp: 76.7, max_temp: 287.8,
  operation_list: ['off', 'Bake', 'Convection Bake', 'Air Fry'],
};

function ovenOptions(args: OvenArgs): NonNullable<Parameters<typeof applianceFixture>[2]> {
  return {
    width: '480px',
    unit: args.homeAssistantUnit,
    apply(states, domain) {
      const { oven, status, timer } = args.bindings;
      if (domain !== 'water_heater' || !oven) return;
      const mode = states[oven]?.state;
      if (status && mode) states[status] = state(mode === 'off' ? 'Off' : mode);
      if (timer && mode === 'off') states[timer] = state('0');
    },
  };
}

const meta = {
  title: 'Appliances/Wall oven',
  render: (args) => applianceFixture('kitchen-wall-oven-card', args, ovenOptions(args)),
  argTypes: {
    ...commonControls,
    homeAssistantUnit: { control: 'radio', options: ['°F', '°C'] },
  },
  args: {
    bindings: {
      oven: 'water_heater.oven', status: 'sensor.oven_status', remote: 'binary_sensor.remote',
      lamp: 'select.oven_light', timer: 'sensor.cook_seconds', probe: 'sensor.food_probe',
      convection: 'switch.convection', sound: 'select.sound', tone: 'select.tone', clock: 'select.clock',
      ge_home_controls: true,
    },
    entities: {
      'water_heater.oven': state('Bake', ovenAttributes), 'sensor.oven_status': state('Baking'),
      'binary_sensor.remote': state('on'), 'select.oven_light': state('Off', { options: ['Off', 'High'] }),
      'sensor.cook_seconds': state('552'), 'sensor.food_probe': state('55', { unit_of_measurement: '°C' }),
      'switch.convection': state('on'), 'select.sound': state('High', { options: ['Off', 'Low', 'High'] }),
      'select.tone': state('On', { options: ['Off', 'On'] }),
      'select.clock': state('12 hour', { options: ['12 hour', '24 hour'] }),
    },
    homeAssistantUnit: '°C',
    serviceError: false,
  },
} satisfies Meta<OvenArgs>;

export default meta;
type Story = StoryObj<OvenArgs>;

export const Simulator: Story = {
  parameters: simulatorParameters,
  render: (args) => simulate('kitchen-wall-oven-card', args, [
    {
      label: 'Cooking',
      fields: [
        {
          label: 'Oven mode',
          options: [['off', 'Off'], 'Bake', 'Convection Bake', 'Air Fry'],
          read: (states) => states['water_heater.oven']?.state ?? 'off',
          write(value, states) {
            return {
              'water_heater.oven': state(value, { ...states['water_heater.oven']?.attributes, operation_mode: value }),
              'sensor.oven_status': state(value === 'off' ? 'Off' : value),
              ...(value === 'off' ? { 'sensor.cook_seconds': state('0') } : {}),
            };
          },
        },
        fahrenheitField('Cavity temperature (°F)', 'water_heater.oven', 'current_temperature', args.homeAssistantUnit),
        fahrenheitField('Target temperature (°F)', 'water_heater.oven', 'temperature', args.homeAssistantUnit),
        stateNumber('Cook time left (seconds)', 'sensor.cook_seconds', 0, 28800),
        stateNumber('Food probe temperature (°C)', 'sensor.food_probe', 0, 200),
        entitySwitch('Remote Enable', 'binary_sensor.remote'),
      ],
    },
    {
      label: 'Oven settings',
      fields: [
        entitySwitch('Oven light', 'select.oven_light', ['Off', 'High']),
        entitySwitch('Convection conversion', 'switch.convection'),
        entityField('Sound level', 'select.sound', ['Off', 'Low', 'High']),
        entitySwitch('End tone', 'select.tone', ['Off', 'On']),
        entityField('Clock format', 'select.clock', ['12 hour', '24 hour']),
      ],
    },
  ], {
    'switch.convection': 'Convection conversion', 'select.sound': 'Sound level',
    'select.tone': 'End tone', 'select.clock': 'Clock format',
  }, ovenOptions(args)),
};

export const Playground: Story = { ...Simulator };
export const Desktop: Story = { ...Simulator, globals: desktopViewport };
export const Mobile: Story = { ...Simulator, globals: mobileViewport };
export const HomeAssistantIntegration: Story = { parameters: integrationParameters };
export const RemoteDisabled: Story = { ...Simulator, args: { entities: { ...meta.args.entities, 'binary_sensor.remote': state('off') } } };
export const Idle: Story = {
  ...Simulator,
  args: { entities: {
    ...meta.args.entities,
    'water_heater.oven': state('off', { ...ovenAttributes, current_temperature: 38, operation_mode: 'off' }),
    'sensor.oven_status': state('Off'), 'sensor.cook_seconds': state('0'),
  } },
};
export const Fahrenheit: Story = {
  ...Simulator,
  args: {
    homeAssistantUnit: '°F',
    entities: {
      ...meta.args.entities,
      'water_heater.oven': state('Bake', {
        ...ovenAttributes, current_temperature: 329, temperature: 350, temperature_unit: '°F', min_temp: 170, max_temp: 550,
      }),
    },
  },
};
