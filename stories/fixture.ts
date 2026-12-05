import '../src/cards.ts';
import './preview.css';
import type { ApplianceConfig, ApplianceTag, EntityAttributes, EntityState, HomeAssistant, LovelaceElement } from '../src/types.ts';

export interface ApplianceArgs {
  bindings: ApplianceConfig;
  entities: Record<string, EntityState>;
  serviceError: boolean;
}

export const mobileViewport = { viewport: { value: 'mobile', isRotated: false } };
export const desktopViewport = { viewport: { value: 'desktop', isRotated: false } };
export const integrationParameters = { options: { showPanel: true } };
export const state = (state: string, attributes?: EntityAttributes): EntityState =>
  attributes ? { state, attributes } : { state };

export const commonControls = {
  bindings: { control: 'object' as const, description: 'Card configuration and entity IDs. Remove a binding to test an optional control.' },
  entities: { control: 'object' as const, description: 'Mock Home Assistant entity states and attributes, keyed by entity ID.' },
  serviceError: { control: 'boolean' as const, description: 'Reject the mock service call to preview the error message.' },
};

interface FixtureOptions {
  unit?: string;
  width?: string;
  apply?: (states: HomeAssistant['states'], domain: string, service: string, data: Record<string, unknown>) => void;
  describe?: {
    action(service: string, data: Record<string, unknown>): string;
    details(id: string, states: HomeAssistant['states']): string;
  };
}

export function applianceFixture(tag: ApplianceTag, args: ApplianceArgs, options: FixtureOptions = {}) {
  return mountAppliance(tag, args, options).preview;
}

export function mountAppliance(tag: ApplianceTag, args: ApplianceArgs, options: FixtureOptions = {}) {
  const preview = document.createElement('main');
  preview.className = 'appliance-preview';
  if (options.width) preview.style.setProperty('--preview-card-width', options.width);
  const card = document.createElement(tag) as LovelaceElement<ApplianceConfig>;
  card.className = 'appliance-preview__card';
  const activity = document.createElement('section');
  activity.className = 'appliance-preview__activity';
  const label = document.createElement('strong');
  label.textContent = options.describe ? 'Appliance activity' : 'Home Assistant output';
  const log = document.createElement('pre');
  log.className = 'appliance-preview__log';
  log.setAttribute('aria-label', label.textContent);
  log.setAttribute('role', 'log');
  log.textContent = options.describe ? 'Use a control on the appliance to see what it does.' : 'Use a control to see its output.';
  activity.append(label, log);
  preview.append(card, activity);

  const states = structuredClone(args.entities);
  const listeners: Array<(previous: HomeAssistant['states']) => void> = [];
  const events: string[] = [];
  const record = (output: string) => {
    events.push(output);
    log.textContent = events.join('\n');
  };
  preview.addEventListener('hass-more-info', (event) => {
    if (event instanceof CustomEvent) {
      record(options.describe?.details(event.detail.entityId, states) ?? `hass-more-info ${JSON.stringify(event.detail)}`);
    }
  });

  const hass: HomeAssistant = {
    states,
    config: { unit_system: { temperature: options.unit } },
    formatEntityState: (item) => item.state,
    async callService(domain, service, data, { entity_id }) {
      record(options.describe?.action(service, data) ?? `${domain}.${service} ${JSON.stringify({ entity_id, ...data })}`);
      if (args.serviceError) throw new Error('Simulated Home Assistant service error.');

      const previous = states[entity_id];
      if (!previous) return;
      const snapshot = { ...states };
      const attributes = { ...previous.attributes };
      let value = previous.state;
      switch (service) {
        case 'set_percentage':
          attributes.percentage = data.percentage;
          value = data.percentage === 0 ? 'off' : 'on';
          break;
        case 'select_option':
          value = String(data.option);
          break;
        case 'toggle':
          value = value === 'off' ? 'on' : 'off';
          break;
        case 'press':
          value = new Date().toISOString();
          break;
        case 'set_temperature':
          attributes.temperature = data.temperature;
          if (attributes.operation_mode === 'off') attributes.operation_mode = value = 'Bake';
          break;
        case 'set_operation_mode':
          attributes.operation_mode = value = String(data.operation_mode);
          break;
      }
      states[entity_id] = state(value, attributes);
      options.apply?.(states, domain, service, data);
      card.hass = hass;
      listeners.forEach((listener) => listener(snapshot));
    },
  };

  card.setConfig(args.bindings);
  card.hass = hass;
  return {
    preview,
    states,
    update(changes: Record<string, EntityState>) {
      Object.assign(states, changes);
      card.hass = hass;
    },
    subscribe(listener: (previous: HomeAssistant['states']) => void) { listeners.push(listener); },
  };
}
