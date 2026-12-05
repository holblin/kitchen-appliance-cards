import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { applianceFixture, commonControls, desktopViewport, integrationParameters, mobileViewport, state } from './fixture.ts';
import type { ApplianceArgs } from './fixture.ts';
import type { HomeAssistant } from '../src/types.ts';
import { diagnosticParameters, lampAndVent, simulatorStory, stateNumber } from './simulator.ts';

interface MicrowaveArgs extends ApplianceArgs {
  countdownSeconds: number | null;
}

const finishAt = (seconds: number) => state(new Date(Date.now() + seconds * 1000).toISOString());
const secondsRemaining = (states: HomeAssistant['states']) => Math.max(0, Math.ceil((Date.parse(states['sensor.finish']?.state ?? '') - Date.now()) / 1000)) || 0;

function simulatedCycle(args: MicrowaveArgs) {
  const cycle = args.entities['sensor.cycle']?.state;
  const seconds = cycle === 'idle' ? 0 : args.countdownSeconds ?? 0;
  return {
    ...args.entities,
    'sensor.finish': cycle === 'cooking' && seconds ? finishAt(seconds) : state('unknown'),
    'sensor.paused_seconds': state(String(seconds)),
  };
}

function stopCycle(args: MicrowaveArgs) {
  const { machine, finish, power } = args.bindings;
  return (states: HomeAssistant['states'], domain: string, service: string) => {
    if (domain === 'button' && service === 'press') {
      if (machine) states[machine] = state('idle');
      if (finish) states[finish] = state('unknown');
      if (power) states[power] = state('0', states[power]?.attributes);
      states['sensor.paused_seconds'] = state('0');
    }
  };
}

const meta = {
  title: 'Appliances/Microwave',
  render: (args) => {
    const { finish } = args.bindings;
    const entities = { ...args.entities };
    if (finish && args.countdownSeconds != null) {
      entities[finish] = finishAt(args.countdownSeconds);
    }
    return applianceFixture('kitchen-microwave-card', { ...args, entities }, {
      apply: stopCycle(args),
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

const microwaveSimulator = (args: MicrowaveArgs) => simulatorStory('kitchen-microwave-card', args, [
    {
      label: 'Door and cooking',
      fields: [
        {
          label: 'Door open',
          toggle: ['off', 'on'],
          read: (states) => states['binary_sensor.door']?.state ?? 'off',
          write(value, states) {
            return {
              'binary_sensor.door': state(value),
              ...(value === 'on' && states['sensor.cycle']?.state === 'cooking' ? {
                'sensor.cycle': state('paused'),
                'sensor.paused_seconds': state(String(secondsRemaining(states))),
                'sensor.finish': state('unknown'),
              } : {}),
            };
          },
        },
        {
          label: 'Cooking state',
          description: 'Close the door before switching to Cooking.',
          if: { arg: 'door-open', truthy: false },
          options: [['idle', 'Idle'], ['cooking', 'Cooking'], ['paused', 'Paused']],
          isOptionDisabled: (value, states) => value === 'cooking' && states['binary_sensor.door']?.state === 'on',
          read: (states) => states['sensor.cycle']?.state ?? 'idle',
          write(value, states) {
            const current = states['sensor.cycle']?.state;
            const remaining = current === 'cooking' ? secondsRemaining(states) : Number(states['sensor.paused_seconds']?.state ?? 0);
            return {
              'sensor.cycle': state(value),
              'sensor.finish': value === 'cooking' ? finishAt(remaining || 125) : state('unknown'),
              'sensor.paused_seconds': state(String(value === 'idle' ? 0 : remaining)),
            };
          },
        },
        {
          label: 'Set time left (seconds)',
          min: 0, max: 5940,
          read: (states) => states['sensor.paused_seconds']?.state ?? '0',
          write(value, states) {
            return {
              'sensor.paused_seconds': state(value),
              ...(states['sensor.cycle']?.state === 'cooking' ? { 'sensor.finish': finishAt(Number(value)) } : {}),
            };
          },
        },
        stateNumber('Reported power (W)', 'sensor.power', 0, 2000, 50),
      ],
    },
    lampAndVent,
  ], {}, { apply: stopCycle(args) }, (seed) => ({ ...seed, entities: simulatedCycle(seed) }));

export const Simulator: Story = microwaveSimulator(meta.args);
export const Playground: Story = { ...Simulator };
export const Desktop: Story = { ...Simulator, globals: desktopViewport };
export const Mobile: Story = { ...Simulator, globals: mobileViewport };
export const HomeAssistantIntegration: Story = { parameters: integrationParameters };
export const DoorOpen: Story = microwaveSimulator({ ...meta.args,
  entities: { ...meta.args.entities, 'binary_sensor.door': state('on'), 'sensor.cycle': state('idle') },
});
export const Paused: Story = microwaveSimulator({ ...meta.args, entities: { ...meta.args.entities, 'sensor.cycle': state('paused') } });
export const WaitingForFinishTime: Story = microwaveSimulator({ ...meta.args, countdownSeconds: null });
export const MissingDoorSensor: Story = { parameters: diagnosticParameters, args: { bindings: { ...meta.args.bindings, door: undefined } } };
