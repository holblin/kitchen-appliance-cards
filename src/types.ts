export interface EntityAttributes {
  [key: string]: unknown;
  options?: string[];
  operation_list?: string[];
  operation_mode?: string;
  temperature_unit?: string;
}

export interface EntityState {
  state: string;
  attributes?: EntityAttributes;
}

export interface HomeAssistant {
  states: Record<string, EntityState | undefined>;
  config?: { unit_system?: { temperature?: string } };
  formatEntityState?(state: EntityState): string;
  callService(
    domain: string,
    service: string,
    data: Record<string, unknown>,
    target: { entity_id: string },
  ): Promise<unknown>;
}

export interface PictureElementsConfig {
  type: 'picture-elements';
  [key: string]: unknown;
}

export type EntityKey =
  | `zone_${1 | 2 | 3 | 4}` | `hot_${1 | 2 | 3 | 4}`
  | 'activity' | 'lock' | 'timer' | 'lamp_level' | 'lamp' | 'fan'
  | 'door' | 'machine' | 'finish' | 'power' | 'stop'
  | 'oven' | 'status' | 'remote' | 'probe' | 'convection' | 'sound' | 'tone' | 'clock';

export type ApplianceConfig = Partial<Record<EntityKey, string>> & {
  type?: string;
  name?: string;
  picture_elements?: PictureElementsConfig;
  ge_home_controls?: boolean;
  grid_options?: Record<string, unknown>;
};

export interface LovelaceElement<Config> extends HTMLElement {
  hass?: HomeAssistant;
  setConfig(config: Config): void;
  getCardSize?(): number;
}

export type ApplianceTag = 'kitchen-cooktop-card' | 'kitchen-microwave-card' | 'kitchen-wall-oven-card';

declare global {
  interface Window {
    customCards?: Array<{ type: string; name: string; description: string; preview: boolean }>;
    loadCardHelpers?: () => Promise<{ createCardElement(config: PictureElementsConfig): LovelaceElement<PictureElementsConfig> }>;
  }
}
