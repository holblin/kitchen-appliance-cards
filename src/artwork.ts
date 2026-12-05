import cooktop from './cooktop.svg?raw';
import microwave from './microwave.svg?raw';
import doorClosed from './doorClosed.svg?raw';
import doorOpen from './doorOpen.svg?raw';
import doorUnknown from './doorUnknown.svg?raw';
import oven from './oven.svg?raw';

const svg = (source: string) => `data:image/svg+xml,${encodeURIComponent(source.trim())}`;

export const artwork = {
  cooktop: svg(cooktop),
  microwave: svg(microwave),
  doorClosed: svg(doorClosed),
  doorOpen: svg(doorOpen),
  doorUnknown: svg(doorUnknown),
  oven: svg(oven),
};
