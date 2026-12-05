import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { applianceFixture, commonControls, desktopViewport, mobileViewport, state } from './fixture.ts';
import type { ApplianceArgs } from './fixture.ts';

const meta = {
  title: 'Appliances/Cooktop',
  render: (args) => applianceFixture('kitchen-cooktop-card', args),
  argTypes: commonControls,
  args: {
    bindings: {
      zone_1: 'sensor.rear_left', hot_1: 'binary_sensor.rear_left_hot',
      zone_2: 'sensor.front_left', hot_2: 'binary_sensor.front_left_hot',
      zone_3: 'sensor.center', hot_3: 'binary_sensor.center_hot',
      zone_4: 'sensor.front_right', hot_4: 'binary_sensor.front_right_hot',
      activity: 'binary_sensor.burners', lock: 'binary_sensor.lock', timer: 'sensor.timer',
      lamp_level: 'select.work_light', fan: 'fan.vent',
    },
    entities: {
      'sensor.rear_left': state('2'), 'binary_sensor.rear_left_hot': state('off'),
      'sensor.front_left': state('6'), 'binary_sensor.front_left_hot': state('off'),
      'sensor.center': state('Off'), 'binary_sensor.center_hot': state('off'),
      'sensor.front_right': state('Off'), 'binary_sensor.front_right_hot': state('on'),
      'binary_sensor.burners': state('on'), 'binary_sensor.lock': state('off'), 'sensor.timer': state('04:15'),
      'select.work_light': state('off', { options: ['off', 'low', 'high'] }),
      'light.work_light': state('off'), 'fan.vent': state('off', { percentage: 0 }),
    },
    serviceError: false,
  },
} satisfies Meta<ApplianceArgs>;

export default meta;
type Story = StoryObj<ApplianceArgs>;

export const Playground: Story = {};
export const Desktop: Story = { globals: desktopViewport };
export const Mobile: Story = { globals: mobileViewport };
export const LightEntity: Story = {
  args: { bindings: { ...meta.args.bindings, lamp_level: undefined, lamp: 'light.work_light' } },
};
export const UnavailableAccessories: Story = {
  args: {
    entities: { ...meta.args.entities, 'select.work_light': state('unavailable'), 'fan.vent': state('unavailable') },
  },
};
