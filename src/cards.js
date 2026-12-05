function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text != null) element.textContent = text;
  if (className) element.className = className;
  return element;
}

const field = (name, domain, label) => ({ name, selector: { entity: { filter: [{ domain }] } }, label });
const form = (fields) => ({ schema: [{ name: 'name', selector: { text: {} } }, ...fields], computeLabel: (entry) => entry.label || 'Card name' });

class ApplianceCard extends HTMLElement {
  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.append(node('style', styles));
    this.card = node('ha-card');
    this.heading = node('h2');
    this.scene = node('div', null, 'scene');
    this.message = node('p', null, 'message');
    this.message.setAttribute('role', 'status');
    this.message.hidden = true;
    this.dialog = node('dialog');
    this.card.append(this.heading, this.scene, this.message);
    root.append(this.card, this.dialog);
  }

  setConfig(config) {
    if (config.picture_elements && config.picture_elements.type !== 'picture-elements') {
      throw new Error('picture_elements must be a Home Assistant picture-elements card.');
    }
    this.config = config;
    if (config.picture_elements) {
      clearTimeout(this.tick);
      this.card.remove();
      this.loadPictureElements(config.picture_elements);
    } else {
      this.picture?.remove();
      this.picture = undefined;
      if (!this.card.parentNode) this.shadowRoot.insertBefore(this.card, this.dialog);
      this.refresh(true);
    }
  }

  async loadPictureElements(config) {
    try {
      const helpers = await window.loadCardHelpers();
      if (this.config.picture_elements !== config) return;
      const picture = helpers.createCardElement(config);
      this.picture?.remove();
      this.picture = picture;
      if (this.home) picture.hass = this.home;
      this.shadowRoot.insertBefore(picture, this.dialog);
    } catch (error) {
      if (this.config.picture_elements !== config) return;
      this.picture?.remove();
      this.picture = node('ha-card', 'Could not load the appliance layout.');
      this.shadowRoot.insertBefore(this.picture, this.dialog);
      console.error('Kitchen Appliance Cards: failed to load picture elements', error);
    }
  }

  set hass(value) {
    this.home = value;
    if (this.picture) this.picture.hass = value;
    this.refresh();
  }

  connectedCallback() { this.refresh(true); }
  disconnectedCallback() { clearTimeout(this.tick); }
  getCardSize() { return this.picture?.getCardSize?.() ?? 5; }
  state(key) { return this.home?.states?.[this.config[key]]; }
  refresh(force = false) {
    if (!this.isConnected || !this.config || this.config.picture_elements) return;
    const signature = Object.values(this.config).filter((value) => typeof value === 'string' && this.home?.states[value]).map((id) => this.home.states[id]);
    if (!force && signature.length === this.signature?.length && signature.every((value, index) => value === this.signature[index])) return;
    this.signature = signature;
    const focused = this.shadowRoot.activeElement?.dataset.button;
    this.heading.textContent = this.config.name || this.constructor.label;
    this.scene.replaceChildren();
    clearTimeout(this.tick);
    this.draw();
    if (focused) [...this.scene.querySelectorAll('button')].find((button) => button.dataset.button === focused)?.focus({ preventScroll: true });
  }

  image(name, overlay = false) {
    const image = node('img', null, overlay ? 'art overlay' : 'art');
    image.alt = '';
    image.src = artwork[name];
    this.scene.append(image);
  }

  pin(element, x, y) {
    element.classList.add('pin');
    element.style.left = `${x}%`;
    element.style.top = `${y}%`;
    this.scene.append(element);
    return element;
  }

  button(text, x, y, action, { disabled = false, className = '' } = {}) {
    const button = node('button', text, `face ${className}`);
    button.type = 'button';
    button.dataset.button = text;
    button.disabled = disabled;
    button.addEventListener('click', action);
    return this.pin(button, x, y);
  }

  info(key) {
    const entityId = this.config[key];
    if (entityId) this.dispatchEvent(new CustomEvent('hass-more-info', { bubbles: true, composed: true, detail: { entityId } }));
  }

  showError(message) {
    this.message.textContent = message;
    this.message.hidden = !message;
  }

  async send(key, action, data = {}, domain) {
    const id = this.config[key];
    if (!id || !available(this.state(key))) return this.showError('This control is unavailable.');
    this.showError('');
    try {
      await this.home.callService(domain ?? id.split('.')[0], action, data, { entity_id: id });
    } catch (error) {
      this.showError(error?.message || 'Home Assistant could not apply that change.');
    }
  }

  open(title, content) {
    const close = node('button', 'Close');
    close.type = 'button';
    close.addEventListener('click', () => this.dialog.close());
    this.dialog.replaceChildren(node('h3', title), ...content, close);
    this.dialog.setAttribute('aria-label', title);
    if (!this.dialog.open) this.dialog.showModal();
    close.focus();
  }

  confirm(title, description, action) {
    const accept = node('button', 'Confirm');
    accept.type = 'button';
    accept.addEventListener('click', () => { this.dialog.close(); action(); });
    this.open(title, [node('p', description), accept]);
  }

  lamp(x, y) {
    const key = this.config.lamp_level ? 'lamp_level' : 'lamp';
    if (!this.config[key]) return;
    const state = this.state(key);
    const on = key === 'lamp_level' ? ['high', 'low'].includes(state?.state) : !['off', 'Off'].includes(state?.state);
    const level = key === 'lamp_level' ? { off: '0%', low: '50%', high: '100%' }[state?.state] : on ? 'On' : 'Off';
    this.button(`Light ${available(state) ? level || '—' : '—'}`, x, y, () => {
      const latest = this.state(key);
      if (key === 'lamp_level') {
        const option = nextLampLevel(latest);
        if (option) this.send(key, 'select_option', { option });
      } else if (this.config.lamp.startsWith('select.')) {
        const option = ['off', 'Off'].includes(latest?.state) ? 'High' : 'Off';
        if (latest.attributes?.options?.includes(option)) this.send(key, 'select_option', { option });
      } else {
        this.send(key, 'toggle');
      }
    }, { disabled: !available(state) });
  }

  vent(x, y) {
    if (!this.config.fan) return;
    const state = this.state('fan');
    const speed = state?.state === 'off' ? 0 : numberValue(state?.attributes?.percentage);
    this.button(`Vent ${speed == null ? '—' : `${speed}%`}`, x, y, () => {
      const percentage = nextFanSpeed(this.state('fan'));
      if (percentage != null) this.send('fan', 'set_percentage', { percentage });
    }, { disabled: nextFanSpeed(state) == null });
  }
}

class CooktopCard extends ApplianceCard {
  static label = 'Cooktop';
  static getConfigForm() {
    const positions = ['Left rear Flex', 'Left front Flex', 'Center', 'Right front'];
    return form([
      ...positions.flatMap((label, index) => [field(`zone_${index + 1}`, 'sensor', `${label} power`), field(`hot_${index + 1}`, 'binary_sensor', `${label} residual heat`)]),
      field('activity', 'binary_sensor', 'Burner activity'), field('lock', 'binary_sensor', 'Child lock'), field('timer', 'sensor', 'Timer'),
      field('lamp_level', 'select', 'Work light level'), field('lamp', 'light', 'Work light switch'), field('fan', 'fan', 'Four-speed vent'),
    ]);
  }
  draw() {
    this.image('cooktop');
    const positions = [['Left rear Flex', 22.5, 29], ['Left front Flex', 22.5, 63], ['Center', 56.2, 37], ['Right front', 81.4, 67]];
    positions.forEach(([label, x, y], index) => {
      const key = `zone_${index + 1}`;
      const hotState = this.state(`hot_${index + 1}`);
      const hot = hotState?.state === 'on';
      const power = this.state(key);
      const active = available(power) && !['off', '0', 'ready'].includes(power.state.toLowerCase());
      const control = this.button(label, x, y, () => this.info(this.config[key] ? key : `hot_${index + 1}`), {
        disabled: !this.config[key] && !this.config[`hot_${index + 1}`], className: `zone${hot ? ' hot' : active ? ' active' : ''}`,
      });
      const value = available(power) ? power.state : '—';
      control.append(node('strong', `${value}${hot ? ' · Hot' : ''}`));
    });
    for (const [key, label, x] of [['activity', 'Burners', 19], ['lock', 'Lock', 50], ['timer', 'Timer', 81]]) {
      if (!this.config[key]) continue;
      const state = this.state(key);
      const value = available(state) ? (this.home?.formatEntityState?.(state) ?? state.state) : '—';
      this.button(`${label} · ${value}`, x, 89, () => this.info(key));
    }
    this.lamp(79, 25);
    this.vent(79, 38);
  }
}

class MicrowaveCard extends ApplianceCard {
  static label = 'Microwave';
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
    this.image({ on: 'doorOpen', off: 'doorClosed' }[this.state('door')?.state] || 'doorUnknown', true);
    const display = this.pin(node('div', null, 'indicator'), 35, 43);
    const digits = node('span');
    const caption = node('small');
    display.append(digits, caption);
    const update = () => {
      const view = microwaveDisplay(this.state('door'), this.state('machine'), this.state('finish'), Date.now());
      digits.textContent = view.text;
      digits.className = view.caption ? 'countdown' : 'door-label';
      caption.textContent = view.caption || '';
      if (view.delay && this.isConnected) this.tick = setTimeout(update, view.delay);
    };
    update();
    const machine = this.state('machine');
    const active = ['active', 'cooking', 'on', 'pause', 'paused'].includes(machine?.state);
    const mode = { active: 'Cooking', on: 'Cooking', cooking: 'Cooking', pause: 'Paused', paused: 'Paused', off: 'Idle', idle: 'Idle' }[machine?.state];
    this.pin(node('span', mode ?? '—', 'indicator'), 81, 26);
    if (this.config.power) {
      const power = this.state('power');
      const watts = available(power) && numberValue(power.state) != null ? `${power.state} ${power.attributes?.unit_of_measurement || ''}`.trim() : '—';
      this.pin(node('span', `Power · ${watts}`, 'indicator'), 81, 44);
    }
    if (active && this.config.stop) {
      this.button('■ Stop', 35, 67, () => this.confirm('Stop microwave?', 'This ends the current cooking cycle.', () => {
        if (['active', 'cooking', 'on', 'pause', 'paused'].includes(this.state('machine')?.state)) {
          // Button entities use "unknown" until pressed. Only "unavailable" blocks the action.
          const id = this.config.stop;
          if (this.home.states[id] && this.home.states[id].state !== 'unavailable') {
            this.home.callService('button', 'press', {}, { entity_id: id }).catch((error) => this.showError(error.message));
          }
        }
      }), { className: 'danger' });
    }
    this.lamp(81, 69);
    this.vent(81, 83);
  }
}

class OvenCard extends ApplianceCard {
  static label = 'Wall oven';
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
    this.pin(node('span', available(actual) ? actual.state : available(state) ? state.state : 'Unavailable', 'indicator'), 46.8, 18.5);
    const reading = (label, value, y) => {
      const text = node('div', null, 'indicator');
      text.append(node('div', label, 'readout-title'), node('div', value, 'temperature'));
      this.pin(text, 50, y);
    };
    const unit = attrs?.temperature_unit;
    const mode = attrs?.operation_mode ?? state?.state;
    const cooking = available(state) && (attrs?.operation_list ?? []).includes(mode) && mode !== 'off';
    reading('Cavity temperature', dualTemperature(available(state) ? attrs?.current_temperature : null, unit), 53);
    reading('Target', dualTemperature(cooking ? attrs?.temperature : null, unit), 66);
    const seconds = numberValue(this.state('timer')?.state);
    if (seconds > 0) this.pin(node('span', `Cook time left · ${duration(Math.ceil(seconds))}`, 'indicator'), 50, 75);
    this.button('Cook', 18, 16, () => this.cookingPanel());
    this.lamp(72, 16);
    this.button('⚙', 84, 16, () => this.settingsPanel()).setAttribute('aria-label', 'Oven settings');
    if (cooking && this.config.ge_home_controls === true) {
      this.button('Turn off', 50, 84, () => this.confirm('Turn oven off?', 'This stops the current cooking cycle.', () => {
        this.send('oven', 'set_operation_mode', { operation_mode: 'off' });
      }), { className: 'danger' });
    }
  }

  cookingPanel() {
    const attrs = this.state('oven')?.attributes || {};
    const current = attrs.operation_mode;
    const modes = (attrs.operation_list ?? []).filter((mode) => mode !== 'off');
    const cooking = modes.includes(current);
    const unit = this.home?.config?.unit_system?.temperature;
    const temp = node('input');
    temp.type = 'number';
    temp.step = '1';
    const target = numberValue(attrs.temperature);
    temp.value = this.draftTemperature ?? (cooking && target != null ? Math.round(unit === '°C' ? target * 9 / 5 + 32 : target) : 350);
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
    const settings = [['convection', 'Convection conversion'], ['sound', 'Sound level'], ['tone', 'End tone'], ['clock', 'Clock format']];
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
];
if (typeof window !== 'undefined') {
  window.customCards ??= [];
  for (const [type, card, description] of cards) {
    if (customElements.get(type)) continue;
    customElements.define(type, card);
    window.customCards.push({ type, name: `Kitchen · ${card.label}`, description, preview: true });
  }
}
