import { microwaveDisplay } from './logic.ts';
import type { HomeAssistant } from './types.ts';

export interface CountdownConfig {
  door: string;
  machine: string;
  finish: string;
}

class KitchenLayoutCountdown extends HTMLElement {
  private readonly display: HTMLDivElement;
  private readonly time: HTMLSpanElement;
  private readonly caption: HTMLSpanElement;
  private config?: CountdownConfig;
  private states?: HomeAssistant['states'];
  private tick?: ReturnType<typeof setTimeout>;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host { display: block; pointer-events: none; text-align: center; }
      .layout-countdown { color: #daefff; }
      .layout-countdown__time { display: block; font: 700 clamp(22px, 5vw, 38px)/1.05 ui-monospace, monospace; font-variant-numeric: tabular-nums; }
      .layout-countdown__caption { display: block; margin-top: 4px; font: 600 12px/1.2 system-ui, sans-serif; color: #b0c8da; }
      .layout-countdown__caption:empty { display: none; }
    `;
    this.display = document.createElement('div');
    this.display.className = 'layout-countdown';
    this.display.hidden = true;
    this.time = document.createElement('span');
    this.time.className = 'layout-countdown__time';
    this.caption = document.createElement('span');
    this.caption.className = 'layout-countdown__caption';
    this.display.append(this.time, this.caption);
    root.append(style, this.display);
  }

  setConfig(config: CountdownConfig) { this.config = config; this.update(); }
  set hass(hass: HomeAssistant) { this.states = hass.states; this.update(); }
  connectedCallback() { this.update(); }
  disconnectedCallback() { clearTimeout(this.tick); }

  update() {
    clearTimeout(this.tick);
    if (!this.isConnected || !this.config || !this.states) return;
    const { door, machine, finish } = this.config;
    const cycle = this.states[machine];
    const doorState = this.states[door];
    this.display.hidden = doorState?.state !== 'off' || !['active', 'pause', 'paused', 'cooking', 'on'].includes(cycle?.state ?? '');
    if (this.display.hidden) return;
    const view = microwaveDisplay(doorState, cycle, this.states[finish], Date.now());
    this.time.textContent = view.text;
    this.caption.textContent = view.caption ?? '';
    if (view.delay) this.tick = setTimeout(() => this.update(), view.delay);
  }
}

if (typeof window !== 'undefined' && !customElements.get('kitchen-microwave-layout-countdown')) {
  customElements.define('kitchen-microwave-layout-countdown', KitchenLayoutCountdown);
}
