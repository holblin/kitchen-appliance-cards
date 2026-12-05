import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { applianceFixture, commonControls, desktopViewport, mobileViewport, state } from './fixture.ts';
import type { ApplianceArgs } from './fixture.ts';

interface OvenArgs extends ApplianceArgs {
  homeAssistantUnit: '°F' | '°C';
}

const ovenAttributes = {
  current_temperature: 165, temperature: 176.7, temperature_unit: '°C',
  operation_mode: 'Bake', min_temp: 76.7, max_temp: 287.8,
  operation_list: ['off', 'Bake', 'Convection Bake', 'Air Fry'],
};

const meta = {
  title: 'Appliances/Wall oven',
  render: (args) => applianceFixture('kitchen-wall-oven-card', args, {
    width: '480px',
    unit: args.homeAssistantUnit,
    apply(states, domain) {
      const { oven, status, timer } = args.bindings;
      if (domain !== 'water_heater' || !oven) return;
      const mode = states[oven]?.state;
      if (status && mode) states[status] = state(mode === 'off' ? 'Off' : mode);
      if (timer && mode === 'off') states[timer] = state('0');
    },
  }),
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

export const Playground: Story = {};
export const Desktop: Story = { globals: desktopViewport };
export const Mobile: Story = { globals: mobileViewport };
export const RemoteDisabled: Story = { args: { entities: { ...meta.args.entities, 'binary_sensor.remote': state('off') } } };
export const Idle: Story = {
  args: { entities: {
    ...meta.args.entities,
    'water_heater.oven': state('off', { ...ovenAttributes, current_temperature: 38, operation_mode: 'off' }),
    'sensor.oven_status': state('Off'), 'sensor.cook_seconds': state('0'),
  } },
};
export const Fahrenheit: Story = {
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
