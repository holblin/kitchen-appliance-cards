import './layout-countdown.ts';
import { artwork } from './artwork.ts';
import styles from './cards.css?inline';
import { available, dualTemperature, duration, microwaveDisplay, nextFanSpeed, nextLampLevel, numberValue, ovenTemperature } from './logic.ts';
import type { ApplianceConfig, EntityKey, EntityState, HomeAssistant, LovelaceElement, PictureElementsConfig } from './types.ts';

function node<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string | null, className?: string): HTMLElementTagNameMap[K];
function node(tag: 'ha-card', text?: string | null, className?: string): HTMLElement;
function node(tag: string, text?: string | null, className?: string) {
  const element = document.createElement(tag);
  if (text != null) element.textContent = text;
  if (className) element.className = className;
  return element;
}

interface Field {
  name: string;
  selector: Record<string, unknown>;
  label?: string;
}

const field = (name: EntityKey, domain: string | string[], label: string): Field =>
  ({ name, selector: { entity: { filter: [{ domain }] } }, label });
const form = (fields: Field[]) =>
  ({ schema: [{ name: 'name', selector: { text: {} } }, ...fields], computeLabel: (entry: Field) => entry.label || 'Card name' });

const accessoryIcons = {
  light: 'M9 18h6m-5 4h4m-5-7c0-2-3-3-3-7a6 6 0 0 1 12 0c0 4-3 5-3 7',
  vent: 'M12 9V5a2 2 0 1 0-4 0c0 2 2 4 4 4Zm3 3h4a2 2 0 1 0 0-4c-2 0-4 2-4 4Zm-3 3v4a2 2 0 1 0 4 0c0-2-2-4-4-4Zm-3-3H5a2 2 0 1 0 0 4c2 0 4-2 4-4Zm6 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
};

function addAccessoryIcon(button: HTMLButtonElement, name: keyof typeof accessoryIcons) {
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  icon.classList.add('appliance-card__accessory-icon');
  const path = document.createElementNS(icon.namespaceURI, 'path');
  path.setAttribute('d', accessoryIcons[name]);
  icon.append(path);
  button.classList.add('appliance-card__control--with-icon');
  button.prepend(icon);
}

const cooktopZones = [
  ['zone_1', 'hot_1', 'Left rear Flex', 22.5, 29],
  ['zone_2', 'hot_2', 'Left front Flex', 22.5, 63],
  ['zone_3', 'hot_3', 'Center', 56.2, 37],
  ['zone_4', 'hot_4', 'Right front', 81.4, 67],
] as const;

abstract class ApplianceCard extends HTMLElement {
  protected abstract readonly label: string;
  protected abstract draw(): void;
  protected config: ApplianceConfig = {};
  protected home?: HomeAssistant;
  protected tick?: ReturnType<typeof setTimeout>;
  private configured = false;
  private readonly root: ShadowRoot;
  private readonly card: HTMLElement;
  private readonly heading: HTMLHeadingElement;
  private readonly scene: HTMLDivElement;
  private readonly message: HTMLParagraphElement;
  protected readonly dialog: HTMLDialogElement;
  private picture?: HTMLElement & Partial<LovelaceElement<PictureElementsConfig>>;
  private signature?: (EntityState | undefined)[];

  constructor() {
    super();
    this.root = this.attachShadow({ mode: 'open' });
    this.root.append(node('style', styles));
    this.card = node('ha-card');
    this.heading = node('h2', null, 'appliance-card__heading');
    this.scene = node('div', null, 'appliance-card__scene');
    this.message = node('p', null, 'appliance-card__message');
    this.message.setAttribute('role', 'status');
    this.message.hidden = true;
    this.dialog = node('dialog', null, 'appliance-card__dialog');
    this.card.append(this.heading, this.scene, this.message);
    this.root.append(this.card, this.dialog);
  }

  setConfig(config: ApplianceConfig) {
    if (config.picture_elements && config.picture_elements.type !== 'picture-elements') {
      throw new Error('picture_elements must be a Home Assistant picture-elements card.');
    }
    this.config = config;
    this.configured = true;
    if (config.picture_elements) {
      clearTimeout(this.tick);
      this.card.remove();
      this.loadPictureElements(config.picture_elements);
    } else {
      this.picture?.remove();
      this.picture = undefined;
      if (!this.card.parentNode) this.root.insertBefore(this.card, this.dialog);
      this.refresh(true);
    }
  }

  private async loadPictureElements(config: PictureElementsConfig) {
    try {
      const helpers = await window.loadCardHelpers?.();
      if (!helpers) throw new Error('Home Assistant card helpers are unavailable.');
      if (this.config.picture_elements !== config) return;
      const picture = helpers.createCardElement(config);
      this.picture?.remove();
      this.picture = picture;
      if (this.home) picture.hass = this.home;
      this.root.insertBefore(picture, this.dialog);
    } catch (error) {
      if (this.config.picture_elements !== config) return;
      this.picture?.remove();
      this.picture = node('ha-card', 'Could not load the appliance layout.');
      this.root.insertBefore(this.picture, this.dialog);
      console.error('Kitchen Appliance Cards: failed to load picture elements', error);
    }
  }

  set hass(value: HomeAssistant) {
    this.home = value;
    if (this.picture) this.picture.hass = value;
    this.refresh();
  }

  connectedCallback() { this.refresh(true); }
  disconnectedCallback() { clearTimeout(this.tick); }
  getCardSize() { return this.picture?.getCardSize?.() ?? 5; }
  state(key: EntityKey) {
    const id = this.config[key];
    return id ? this.home?.states[id] : undefined;
  }
  refresh(force = false) {
    if (!this.isConnected || !this.configured || this.config.picture_elements) return;
    const signature = Object.values(this.config).flatMap((value) => {
      const state = typeof value === 'string' ? this.home?.states[value] : undefined;
      return state ? [state] : [];
    });
    const previous = this.signature;
    if (!force && signature.length === previous?.length && signature.every((value, index) => value === previous[index])) return;
    this.signature = signature;
    const focused = this.root.activeElement instanceof HTMLElement ? this.root.activeElement.dataset.button : undefined;
    this.heading.textContent = this.config.name || this.label;
    this.scene.replaceChildren();
    clearTimeout(this.tick);
    this.draw();
    if (focused) [...this.scene.querySelectorAll('button')].find((button) => button.dataset.button === focused)?.focus({ preventScroll: true });
  }

  image(name: keyof typeof artwork, overlay = false) {
    const image = node('img', null, 'appliance-card__artwork');
    if (overlay) image.classList.add('appliance-card__artwork--overlay');
    image.alt = '';
    image.src = artwork[name];
    this.scene.append(image);
  }

  pin<T extends HTMLElement>(element: T, x: number, y: number): T {
    element.classList.add('appliance-card__pin');
    element.style.left = `${x}%`;
    element.style.top = `${y}%`;
    this.scene.append(element);
    return element;
  }

  button(text: string, x: number, y: number, action: () => void, { disabled = false, modifiers = [] }: { disabled?: boolean; modifiers?: string[] } = {}) {
    const button = node('button', text, 'appliance-card__control');
    button.classList.add(...modifiers.map((modifier) => `appliance-card__control--${modifier}`));
    button.type = 'button';
    button.dataset.button = text;
    button.disabled = disabled;
    button.addEventListener('click', action);
    return this.pin(button, x, y);
  }

  info(key: EntityKey) {
    const entityId = this.config[key];
    if (entityId) this.dispatchEvent(new CustomEvent('hass-more-info', { bubbles: true, composed: true, detail: { entityId } }));
  }

  showError(message: string) {
    this.message.textContent = message;
    this.message.hidden = !message;
  }

  async send(key: EntityKey, action: string, data: Record<string, unknown> = {}, domain?: string) {
    const id = this.config[key];
    if (!id || !this.home || !available(this.state(key))) return this.showError('This control is unavailable.');
    this.showError('');
    try {
      await this.home.callService(domain ?? id.split('.')[0], action, data, { entity_id: id });
    } catch (error) {
      this.showError(error instanceof Error ? error.message : 'Home Assistant could not apply that change.');
    }
  }

  open(title: string, content: HTMLElement[]) {
    const close = node('button', 'Close');
    close.type = 'button';
    close.addEventListener('click', () => this.dialog.close());
    this.dialog.replaceChildren(node('h3', title), ...content, close);
    this.dialog.setAttribute('aria-label', title);
    if (!this.dialog.open) this.dialog.showModal();
    close.focus();
  }

  confirm(title: string, description: string, action: () => void) {
    const accept = node('button', 'Confirm');
    accept.type = 'button';
    accept.addEventListener('click', () => { this.dialog.close(); action(); });
    this.open(title, [node('p', description), accept]);
  }

  lamp(x: number, y: number, withIcon = false) {
    const key = this.config.lamp_level ? 'lamp_level' : 'lamp';
    if (!this.config[key]) return;
    const state = this.state(key);
    const levels: Record<string, string> = { off: '0%', low: '50%', high: '100%' };
    const on = !['off', 'Off'].includes(state?.state ?? '');
    const level = key === 'lamp_level' ? levels[state?.state ?? ''] : on ? 'On' : 'Off';
    const button = this.button(`Light ${available(state) ? level || '—' : '—'}`, x, y, () => {
      const latest = this.state(key);
      if (key === 'lamp_level') {
        const option = nextLampLevel(latest);
        if (option) this.send(key, 'select_option', { option });
      } else if (this.config.lamp?.startsWith('select.')) {
        const option = ['off', 'Off'].includes(latest?.state ?? '') ? 'High' : 'Off';
        if (latest?.attributes?.options?.includes(option)) this.send(key, 'select_option', { option });
      } else {
        this.send(key, 'toggle');
      }
    }, { disabled: !available(state) });
    if (withIcon) addAccessoryIcon(button, 'light');
  }

  vent(x: number, y: number, withIcon = false) {
    if (!this.config.fan) return;
    const state = this.state('fan');
    const speed = state?.state === 'off' ? 0 : numberValue(state?.attributes?.percentage);
    const button = this.button(`Vent ${speed == null ? '—' : `${speed}%`}`, x, y, () => {
      const percentage = nextFanSpeed(this.state('fan'));
      if (percentage != null) this.send('fan', 'set_percentage', { percentage });
    }, { disabled: nextFanSpeed(state) == null });
    if (withIcon) addAccessoryIcon(button, 'vent');
  }
}

class CooktopCard extends ApplianceCard {
  static label = 'Cooktop';
  protected readonly label = CooktopCard.label;
  static getConfigForm() {
    return form([
      ...cooktopZones.flatMap(([power, heat, label]) => [field(power, 'sensor', `${label} power`), field(heat, 'binary_sensor', `${label} residual heat`)]),
      field('activity', 'binary_sensor', 'Burner activity'), field('lock', 'binary_sensor', 'Child lock'), field('timer', 'sensor', 'Timer'),
      field('lamp_level', 'select', 'Work light level'), field('lamp', 'light', 'Work light switch'), field('fan', 'fan', 'Four-speed vent'),
    ]);
  }
  draw() {
    this.image('cooktop');
    cooktopZones.forEach(([key, heatKey, label, x, y]) => {
      const hotState = this.state(heatKey);
      const hot = hotState?.state === 'on';
      const power = this.state(key);
      const active = available(power) && !['off', '0', 'ready'].includes(power.state.toLowerCase());
      const control = this.button(label, x, y, () => this.info(this.config[key] ? key : heatKey), {
        disabled: !this.config[key] && !this.config[heatKey],
        modifiers: ['zone', ...(hot ? ['hot'] : active ? ['active'] : [])],
      });
      const value = available(power) ? power.state : '—';
      control.append(node('strong', `${value}${hot ? ' · Hot' : ''}`, 'appliance-card__zone-value'));
    });
    for (const [key, label, x] of [['activity', 'Burners', 19], ['lock', 'Lock', 50], ['timer', 'Timer', 81]] as const) {
      if (!this.config[key]) continue;
      const state = this.state(key);
      const value = available(state) ? (this.home?.formatEntityState?.(state) ?? state.state) : '—';
      this.button(`${label} · ${value}`, x, 89, () => this.info(key));
    }
    this.lamp(79, 25, true);
    this.vent(79, 38, true);
  }
}

class MicrowaveCard extends ApplianceCard {
  static label = 'Microwave';
  protected readonly label = MicrowaveCard.label;
  static getConfigForm() {
    return form([
      field('door', 'binary_sensor', 'Door sensor'), field('machine', ['sensor', 'binary_sensor'], 'Cooking state'),
      field('finish', 'sensor', 'Estimated finish timestamp'), field('power', 'sensor', 'Reported power'),
      field('stop', 'button', 'Stop button'), field('lamp_level', 'select', 'Work light level'), field('lamp', 'light', 'Work light switch'),
      field('fan', 'fan', 'Four-speed vent'),
    ]);
  }
  draw() {
    this.image('microwave');
    const door = this.state('door')?.state;
    this.image(door === 'on' ? 'doorOpen' : door === 'off' ? 'doorClosed' : 'doorUnknown', true);
    const display = this.pin(node('div', null, 'appliance-card__indicator'), 35, 43);
    const digits = node('span');
    const caption = node('small', null, 'appliance-card__caption');
    display.append(digits, caption);
    const update = () => {
      const view = microwaveDisplay(this.state('door'), this.state('machine'), this.state('finish'), Date.now());
      digits.textContent = view.text;
      digits.className = view.caption ? 'appliance-card__countdown' : 'appliance-card__door-label';
      caption.textContent = view.caption || '';
      if (view.delay && this.isConnected) this.tick = setTimeout(update, view.delay);
    };
    update();
    const machine = this.state('machine');
    const cycleStates = ['active', 'cooking', 'on', 'pause', 'paused'];
    const active = cycleStates.includes(machine?.state ?? '');
    const modes: Record<string, string> = { active: 'Cooking', on: 'Cooking', cooking: 'Cooking', pause: 'Paused', paused: 'Paused', off: 'Idle', idle: 'Idle' };
    this.pin(node('span', modes[machine?.state ?? ''] ?? '—', 'appliance-card__indicator'), 81, 26);
    if (this.config.power) {
      const power = this.state('power');
      const watts = available(power) && numberValue(power.state) != null ? `${power.state} ${power.attributes?.unit_of_measurement || ''}`.trim() : '—';
      this.pin(node('span', `Power · ${watts}`, 'appliance-card__indicator'), 81, 44);
    }
    if (active && this.config.stop) {
      this.button('■ Stop', 35, 67, () => this.confirm('Stop microwave?', 'This ends the current cooking cycle.', () => {
        if (cycleStates.includes(this.state('machine')?.state ?? '')) {
          // Button entities use "unknown" until pressed. Only "unavailable" blocks the action.
          const id = this.config.stop;
          const button = this.state('stop');
          if (id && button && button.state !== 'unavailable') {
            this.home?.callService('button', 'press', {}, { entity_id: id }).catch((error: unknown) => {
              this.showError(error instanceof Error ? error.message : 'Home Assistant could not apply that change.');
            });
          }
        }
      }), { modifiers: ['danger'] });
    }
    this.lamp(81, 69);
    this.vent(81, 83);
  }
}

class OvenCard extends ApplianceCard {
  static label = 'Wall oven';
  protected readonly label = OvenCard.label;
  private draftTemperature?: string;
  static getConfigForm() {
    return form([
      field('oven', 'water_heater', 'Oven'), field('status', 'sensor', 'Oven status'), field('remote', 'binary_sensor', 'Remote Enable'),
      field('lamp', ['select', 'light', 'switch'], 'Oven light'), field('timer', 'sensor', 'Cook time left (seconds)'),
      field('probe', 'sensor', 'Food probe temperature'), field('convection', 'switch', 'Convection conversion'),
      field('sound', 'select', 'Sound level'), field('tone', 'select', 'End tone'), field('clock', 'select', 'Clock format'),
      { name: 'ge_home_controls', selector: { boolean: {} }, label: 'Enable heat controls for compatible GE Home ovens' },
    ]);
  }

  canHeat() { return this.config.ge_home_controls === true && this.state('remote')?.state === 'on' && available(this.state('oven')); }

  draw() {
    this.image('oven');
    const state = this.state('oven');
    const attrs = state?.attributes;
    const actual = this.state('status');
    this.pin(node('span', available(actual) ? actual.state : available(state) ? state.state : 'Unavailable', 'appliance-card__indicator'), 46.8, 18.5);
    const reading = (label: string, value: string, y: number) => {
      const text = node('div', null, 'appliance-card__indicator');
      text.append(node('div', label, 'appliance-card__readout-title'), node('div', value, 'appliance-card__temperature'));
      this.pin(text, 50, y);
    };
    const unit = attrs?.temperature_unit;
    const mode = attrs?.operation_mode ?? state?.state;
    const cooking = available(state) && mode && (attrs?.operation_list ?? []).includes(mode) && mode !== 'off';
    reading('Cavity temperature', dualTemperature(available(state) ? attrs?.current_temperature : null, unit), 53);
    reading('Target', dualTemperature(cooking ? attrs?.temperature : null, unit), 66);
    const seconds = numberValue(this.state('timer')?.state);
    if (seconds != null && seconds > 0) this.pin(node('span', `Cook time left · ${duration(Math.ceil(seconds))}`, 'appliance-card__indicator'), 50, 75);
    this.button('Cook', 18, 16, () => this.cookingPanel());
    this.lamp(72, 16);
    this.button('⚙', 84, 16, () => this.settingsPanel()).setAttribute('aria-label', 'Oven settings');
    if (cooking && this.config.ge_home_controls === true) {
      this.button('Turn off', 50, 84, () => this.confirm('Turn oven off?', 'This stops the current cooking cycle.', () => {
        this.send('oven', 'set_operation_mode', { operation_mode: 'off' });
      }), { modifiers: ['danger'] });
    }
  }

  cookingPanel() {
    const attrs = this.state('oven')?.attributes || {};
    const current = attrs.operation_mode ?? '';
    const modes = (attrs.operation_list ?? []).filter((mode) => mode !== 'off');
    const cooking = modes.includes(current);
    const unit = this.home?.config?.unit_system?.temperature;
    const temp = node('input');
    temp.type = 'number';
    temp.step = '1';
    const target = numberValue(attrs.temperature);
    temp.value = this.draftTemperature ?? String(cooking && target != null ? Math.round(unit === '°C' ? target * 9 / 5 + 32 : target) : 350);
    const tempLabel = node('label', 'Temperature (°F)');
    tempLabel.append(temp);
    const converted = node('p', dualTemperature(temp.value, '°F'));
    temp.addEventListener('input', () => {
      this.draftTemperature = temp.value;
      converted.textContent = dualTemperature(temp.value, '°F');
    });
    const modeSelect = node('select');
    for (const mode of modes) {
      const option = node('option', mode);
      option.value = mode;
      modeSelect.append(option);
    }
    modeSelect.value = cooking ? current : modes.includes('Bake') ? 'Bake' : modes[0] || '';
    const modeLabel = node('label', 'Cooking mode');
    modeLabel.append(modeSelect);
    const status = node('p', this.canHeat() ? 'Remote Enable is on. Cook duration and delayed start are set at the oven.' : 'Remote heat controls are unavailable.');
    const probe = this.state('probe');
    const probeReading = node('p', available(probe) ? `Food probe · ${dualTemperature(probe.state, probe.attributes?.unit_of_measurement)}` : '');
    const apply = node('button', current === 'off' ? 'Start Bake' : 'Apply temperature');
    const changeMode = node('button', 'Change running mode');
    const updateButtons = () => {
      apply.disabled = !this.canHeat() || (current === 'off' && modeSelect.value !== 'Bake') || (current !== 'off' && !cooking);
      changeMode.disabled = !this.canHeat() || !cooking || modeSelect.value === current;
      if (current === 'off' && modeSelect.value !== 'Bake' && this.canHeat()) status.textContent = 'Start this mode at the oven. Bake can start here at the selected temperature.';
      else status.textContent = this.canHeat() ? 'Remote Enable is on. Cook duration and delayed start are set at the oven.' : 'Remote heat controls are unavailable.';
    };
    modeSelect.addEventListener('change', updateButtons);
    updateButtons();
    apply.addEventListener('click', () => {
      const selected = ovenTemperature(temp.value, unit, this.state('oven')?.attributes);
      if (selected == null) {
        status.textContent = 'Enter a temperature within the limits reported by the oven.';
        return;
      }
      const fromOff = current === 'off';
      this.confirm(fromOff ? 'Start Bake?' : 'Change oven temperature?', `Set ${dualTemperature(temp.value, '°F')}.`, () => {
        if (this.canHeat() && this.state('oven')?.attributes?.operation_mode === current) this.send('oven', 'set_temperature', { temperature: selected });
        else this.showError('Oven status changed. Open Cook to review the current state.');
      });
    });
    changeMode.addEventListener('click', () => {
      const mode = modeSelect.value;
      this.confirm(`Switch to ${mode}?`, 'The oven keeps its current target temperature when changing modes.', () => {
        const latest = this.state('oven')?.attributes;
        if (this.canHeat() && latest?.operation_mode === current && latest.operation_list?.includes(mode) && mode !== 'off') {
          this.send('oven', 'set_operation_mode', { operation_mode: mode });
        }
      });
    });
    this.open('Oven cooking', [modeLabel, tempLabel, converted, status, probeReading, apply, ...(cooking ? [changeMode] : [])]);
  }

  settingsPanel() {
    const settings = [['convection', 'Convection conversion'], ['sound', 'Sound level'], ['tone', 'End tone'], ['clock', 'Clock format']] as const;
    const rows = settings.filter(([key]) => this.config[key]).map(([key, title]) => {
      const button = node('button', title);
      button.type = 'button';
      button.addEventListener('click', () => { this.dialog.close(); this.info(key); });
      return button;
    });
    this.open('Oven settings', rows.length ? rows : [node('p', 'Choose settings entities in the card editor.')]);
  }
}

const cards = [
  ['kitchen-cooktop-card', CooktopCard, 'Top-down cooktop with configurable zones and residual-heat indicators.'],
  ['kitchen-microwave-card', MicrowaveCard, 'Microwave door, live countdown and accessory controls.'],
  ['kitchen-wall-oven-card', OvenCard, 'Wall oven with dual-unit temperatures and optional GE Home controls.'],
] as const;
if (typeof window !== 'undefined') {
  window.customCards ??= [];
  for (const [type, card, description] of cards) {
    if (customElements.get(type)) continue;
    customElements.define(type, card);
    window.customCards.push({ type, name: `Kitchen · ${card.label}`, description, preview: true });
  }
}
