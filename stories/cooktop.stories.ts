import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { applianceFixture, commonControls, desktopViewport, mobileViewport, state } from './fixture.ts';
import type { ApplianceArgs } from './fixture.ts';
import { duration } from '../src/logic.ts';
import { entityField, lampAndVent, onOff, simulate, simulatorParameters } from './simulator.ts';
import type { SimulatorGroup } from './simulator.ts';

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

const zones = [
  ['Left rear Flex', 'sensor.rear_left', 'binary_sensor.rear_left_hot'],
  ['Left front Flex', 'sensor.front_left', 'binary_sensor.front_left_hot'],
  ['Center', 'sensor.center', 'binary_sensor.center_hot'],
  ['Right front', 'sensor.front_right', 'binary_sensor.front_right_hot'],
] as const;

export const Simulator: Story = {
  parameters: simulatorParameters,
  render: (args) => simulate('kitchen-cooktop-card', args, [
    ...zones.map<SimulatorGroup>(([label, power, heat]) => ({
      label,
      fields: [
        {
          label: `${label} power`,
          options: [['0', 'Off'], ...Array.from({ length: 9 }, (_, index) => String(index + 1)), 'Boost'],
          read: (states) => states[power]?.state === 'Off' ? '0' : states[power]?.state ?? '0',
          write(value, states) {
            const active = zones.some(([, id]) => !['0', 'Off'].includes((id === power ? value : states[id]?.state) ?? '0'));
            return { [power]: state(value === '0' ? 'Off' : value), 'binary_sensor.burners': state(active ? 'on' : 'off') };
          },
        },
        entityField(`${label} residual heat`, heat, [['off', 'Cool'], ['on', 'Hot']]),
      ],
    })),
    {
      label: 'Cooktop settings',
      fields: [
        entityField('Child lock', 'binary_sensor.lock', onOff),
        {
          label: 'Timer (seconds)',
          min: 0, max: 7200,
          read(states) {
            const [minutes = '0', seconds = '0'] = (states['sensor.timer']?.state ?? '').split(':');
            return String(Number(minutes) * 60 + Number(seconds));
          },
          write: (value) => ({ 'sensor.timer': state(duration(Number(value))) }),
        },
      ],
    },
    lampAndVent,
  ], {
    ...Object.fromEntries(zones.map(([label, id]) => [id, label])),
    'binary_sensor.burners': 'Burner activity', 'binary_sensor.lock': 'Child lock', 'sensor.timer': 'Timer',
  }),
};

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
