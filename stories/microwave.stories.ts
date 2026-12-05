import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { applianceFixture, commonControls, desktopViewport, mobileViewport, state } from './fixture.ts';
import type { ApplianceArgs } from './fixture.ts';

interface MicrowaveArgs extends ApplianceArgs {
  countdownSeconds: number | null;
}

const meta = {
  title: 'Appliances/Microwave',
  render: (args) => {
    const { finish, machine, power } = args.bindings;
    const entities = { ...args.entities };
    if (finish && args.countdownSeconds != null) {
      entities[finish] = state(new Date(Date.now() + args.countdownSeconds * 1000).toISOString());
    }
    return applianceFixture('kitchen-microwave-card', { ...args, entities }, {
      apply(states, domain, service) {
        if (domain === 'button' && service === 'press') {
          if (machine) states[machine] = state('idle');
          if (finish) states[finish] = state('unknown');
          if (power) states[power] = state('0', states[power]?.attributes);
        }
      },
    });
  },
  argTypes: {
    ...commonControls,
    countdownSeconds: { control: 'number', description: 'Seconds from now. Set to null to use the finish timestamp in Entities.' },
  },
  args: {
    bindings: {
      door: 'binary_sensor.door', machine: 'sensor.cycle', finish: 'sensor.finish', power: 'sensor.power',
      stop: 'button.stop', lamp_level: 'select.work_light', fan: 'fan.vent',
    },
    entities: {
      'binary_sensor.door': state('off'), 'sensor.cycle': state('cooking'), 'sensor.finish': state('unknown'),
      'sensor.power': state('900', { unit_of_measurement: 'W' }), 'button.stop': state('unknown'),
      'select.work_light': state('high', { options: ['off', 'low', 'high'] }), 'light.work_light': state('off'),
      'fan.vent': state('on', { percentage: 75 }),
    },
    countdownSeconds: 125,
    serviceError: false,
  },
} satisfies Meta<MicrowaveArgs>;

export default meta;
type Story = StoryObj<MicrowaveArgs>;

export const Playground: Story = {};
export const Desktop: Story = { globals: desktopViewport };
export const Mobile: Story = { globals: mobileViewport };
export const DoorOpen: Story = {
  args: { entities: { ...meta.args.entities, 'binary_sensor.door': state('on'), 'sensor.cycle': state('idle') } },
};
export const Paused: Story = { args: { entities: { ...meta.args.entities, 'sensor.cycle': state('paused') } } };
export const WaitingForFinishTime: Story = { args: { countdownSeconds: null } };
export const MissingDoorSensor: Story = { args: { bindings: { ...meta.args.bindings, door: undefined } } };
