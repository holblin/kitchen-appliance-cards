import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import type { ApplianceConfig, HomeAssistant, LovelaceElement } from '../src/types.ts';
import type { CountdownConfig } from '../src/layout-countdown.ts';

const story = (page: Page, id: string) => page.goto(`iframe.html?id=appliances-${id}&viewMode=story`);
const output = (page: Page) => page.getByRole('log', { name: 'Home Assistant output' });
const confirm = (page: Page) => page.getByRole('button', { name: 'Confirm', exact: true }).click();
const activity = (page: Page) => page.getByRole('log', { name: 'Appliance activity' });
const controls = (page: Page) => page.getByRole('tabpanel', { name: /^Controls/ });
async function openControls(page: Page, id: string) {
  await page.goto(`./?path=/story/appliances-${id}`);
  return page.frameLocator('#storybook-preview-iframe');
}

test('Storybook shows sliders in its Controls panel and entity mapping only in Integration', async ({ page }) => {
  const preview = await openControls(page, 'cooktop--desktop');
  await expect(controls(page).getByRole('slider', { name: 'center-power' })).toBeVisible();
  await expect(preview.getByRole('slider')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Edit bindings as JSON' })).toBeHidden();

  await page.getByRole('row', { name: 'Home Assistant Integration', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Edit bindings as JSON' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Edit entities as JSON' })).toBeVisible();
});

test('cooktop simulator edits the zones and keeps its icon controls in sync', async ({ page }) => {
  const preview = await openControls(page, 'cooktop--desktop');
  const panel = controls(page);
  const centerPower = panel.getByRole('slider', { name: 'center-power' });
  await centerPower.press('End');
  await expect(centerPower).toHaveValue('10');
  await panel.getByRole('switch', { name: 'center-residual-heat' }).press('Space');
  await expect(preview.getByRole('button', { name: /Center.*Boost.*Hot/ })).toBeVisible();
  await panel.getByRole('row', { name: /Timer \(seconds\)/ }).getByRole('spinbutton').fill('60');
  await expect(preview.getByRole('button', { name: 'Timer · 01:00' })).toBeVisible();
  const vent = preview.getByRole('button', { name: 'Vent 0%' });
  await expect(vent.locator('svg[aria-hidden="true"]')).toBeVisible();
  await vent.click();
  await expect(panel.getByRole('slider', { name: 'vent-speed' })).toHaveValue('100');
  await expect(preview.getByRole('log', { name: 'Appliance activity' })).toContainText('Vent set to 100%.');
  const light = preview.getByRole('button', { name: 'Light 0%' });
  await expect(light.locator('svg[aria-hidden="true"]')).toBeVisible();
  await light.click();
  await expect(panel.getByRole('slider', { name: 'work-light-level' })).toHaveValue('100');
  await panel.getByRole('button', { name: 'Reset controls' }).click();
  await expect(centerPower).toHaveValue('0');
  await expect(preview.getByRole('button', { name: /Center.*Off/ })).toBeVisible();
});

test('microwave simulator pauses on door open and updates its controls after Stop', async ({ page }) => {
  const preview = await openControls(page, 'microwave--mobile');
  const panel = controls(page);
  const door = panel.getByRole('switch', { name: 'door-open', exact: true });
  const cycle = panel.getByRole('combobox', { name: 'cooking-state' });
  await door.press('Space');
  await expect(preview.getByText('Door open', { exact: true })).toBeVisible();
  await expect(cycle).toBeHidden();
  await door.press('Space');
  await expect(preview.locator('.appliance-card__door-label')).toHaveText('Paused');
  await expect(cycle).toHaveValue('Paused');
  await panel.getByRole('row', { name: /Set time left/ }).getByRole('spinbutton').fill('75');
  await cycle.selectOption({ label: 'Cooking' });
  await expect(preview.locator('.appliance-card__countdown')).toHaveText(/^01:1[345]$/);
  await preview.getByRole('button', { name: /Stop/ }).click();
  await preview.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(cycle).toHaveValue('Idle');
  await expect(preview.getByRole('log', { name: 'Appliance activity' })).toContainText('Microwave stopped.');
});

test('oven simulator updates readouts, honors Remote Enable and reflects light actions', async ({ page }) => {
  const preview = await openControls(page, 'wall-oven--playground');
  const panel = controls(page);
  await panel.getByRole('slider', { name: 'cavity-temperature-f' }).fill('212');
  await expect(preview.getByText('212°F / 100°C')).toBeVisible();
  await panel.getByRole('switch', { name: 'remote-enable' }).press('Space');
  await preview.getByRole('button', { name: 'Cook', exact: true }).click();
  await expect(preview.getByRole('button', { name: 'Apply temperature' })).toBeDisabled();
  await preview.getByRole('button', { name: 'Close', exact: true }).click();
  await preview.getByRole('button', { name: 'Light Off' }).click();
  await expect(panel.getByRole('switch', { name: 'oven-light' })).toBeChecked();
  await expect(preview.getByRole('log', { name: 'Appliance activity' })).toContainText('Light turned on.');
});

test('cooktop zones and status request details, and accessories cycle through their values', async ({ page }) => {
  await story(page, 'cooktop--home-assistant-integration');
  for (const [label, entity] of [
    ['Left rear Flex', 'sensor.rear_left'], ['Left front Flex', 'sensor.front_left'],
    ['Center', 'sensor.center'], ['Right front', 'sensor.front_right'],
    ['Burners', 'binary_sensor.burners'], ['Lock', 'binary_sensor.lock'], ['Timer', 'sensor.timer'],
  ]) {
    await page.getByRole('button', { name: new RegExp(label) }).click();
    await expect(output(page)).toContainText(`hass-more-info {"entityId":"${entity}"}`);
  }
  await expect(page.getByRole('button', { name: /Right front.*Hot/ })).toBeVisible();

  for (const [before, after] of [[0, 100], [100, 75], [75, 50], [50, 25], [25, 0]]) {
    await page.getByRole('button', { name: `Vent ${before}%` }).click();
    await expect(output(page)).toContainText(`fan.set_percentage {"entity_id":"fan.vent","percentage":${after}}`);
    await expect(page.getByRole('button', { name: `Vent ${after}%` })).toBeVisible();
  }
  await page.getByRole('button', { name: 'Light 0%' }).click();
  await expect(output(page)).toContainText('select.select_option {"entity_id":"select.work_light","option":"high"}');
  await page.getByRole('button', { name: 'Light 100%' }).click();
  await expect(page.getByRole('button', { name: 'Light 0%' })).toBeVisible();

  await story(page, 'cooktop--light-entity');
  await page.getByRole('button', { name: 'Light Off' }).click();
  await expect(output(page)).toContainText('light.toggle');
  await expect(page.getByRole('button', { name: 'Light On' })).toBeVisible();
  await story(page, 'cooktop--unavailable-accessories');
  await expect(page.getByRole('button', { name: 'Vent —' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Light —' })).toBeDisabled();
});

test('microwave shows power and a live countdown, and requires confirmation to stop', async ({ page }) => {
  await story(page, 'microwave--home-assistant-integration');
  await expect(page.getByText('Power · 900 W')).toBeVisible();
  const clock = page.locator('.appliance-card__countdown');
  await expect(clock).toHaveText(/^02:\d\d$/);
  const first = await clock.textContent();
  await expect(clock).not.toHaveText(first ?? '');
  await page.getByRole('button', { name: 'Light 100%' }).click();
  await expect(page.getByRole('button', { name: 'Light 0%' })).toBeVisible();
  await page.getByRole('button', { name: 'Vent 75%' }).click();
  await expect(output(page)).toContainText('"percentage":50');
  await page.getByRole('button', { name: /Stop/ }).click();
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(output(page)).not.toContainText('button.press');
  await page.getByRole('button', { name: /Stop/ }).click();
  await confirm(page);
  await expect(output(page)).toContainText('button.press {"entity_id":"button.stop"}');
  await expect(page.getByText('Door closed')).toBeVisible();
  await expect(page.getByRole('button', { name: /Stop/ })).toHaveCount(0);

  for (const [scenario, display] of [
    ['door-open', 'Door open'], ['paused', 'Paused'], ['waiting-for-finish-time', 'Waiting for finish time'],
    ['missing-door-sensor', 'Door unavailable'],
  ]) {
    await story(page, `microwave--${scenario}`);
    await expect(page.locator('kitchen-microwave-card').getByText(display, { exact: true }).first()).toBeVisible();
  }
});

test('wall oven changes temperature and mode, displays settings and stops with confirmation', async ({ page }) => {
  await story(page, 'wall-oven--home-assistant-integration');
  await expect(page.getByText('329°F / 165°C')).toBeVisible();
  await expect(page.getByText('Cook time left · 09:12')).toBeVisible();
  await page.getByRole('button', { name: 'Light Off' }).click();
  await expect(output(page)).toContainText('"option":"High"');
  for (const [label, entity] of [
    ['Convection conversion', 'switch.convection'], ['Sound level', 'select.sound'],
    ['End tone', 'select.tone'], ['Clock format', 'select.clock'],
  ]) {
    await page.getByRole('button', { name: 'Oven settings' }).click();
    await page.getByRole('button', { name: label }).click();
    await expect(output(page)).toContainText(`hass-more-info {"entityId":"${entity}"}`);
  }
  await page.getByRole('button', { name: 'Cook', exact: true }).click();
  await expect(page.getByText('Food probe · 131°F / 55°C')).toBeVisible();
  await page.getByRole('spinbutton', { name: 'Temperature (°F)' }).fill('600');
  await page.getByRole('button', { name: 'Apply temperature' }).click();
  await expect(page.getByText(/temperature within the limits/)).toBeVisible();
  await page.getByRole('spinbutton', { name: 'Temperature (°F)' }).fill('365');
  await page.getByRole('button', { name: 'Apply temperature' }).click();
  await confirm(page);
  await expect(output(page)).toContainText('water_heater.set_temperature {"entity_id":"water_heater.oven","temperature":185}');
  await expect(page.getByText('365°F / 185°C', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Cook', exact: true }).click();
  await page.getByLabel('Cooking mode').selectOption('Air Fry');
  await page.getByRole('button', { name: 'Change running mode' }).click();
  await confirm(page);
  await expect(output(page)).toContainText('"operation_mode":"Air Fry"');
  await page.getByRole('button', { name: 'Turn off', exact: true }).click();
  await confirm(page);
  await expect(output(page)).toContainText('"operation_mode":"off"');
  await expect(page.getByRole('button', { name: 'Turn off', exact: true })).toHaveCount(0);
});

test('wall oven respects Remote Enable and allows Bake from idle', async ({ page }) => {
  await story(page, 'wall-oven--remote-disabled');
  await page.getByRole('button', { name: 'Cook', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Apply temperature' })).toBeDisabled();
  await story(page, 'wall-oven--idle');
  await page.getByRole('button', { name: 'Cook', exact: true }).click();
  await page.getByLabel('Cooking mode').selectOption('Air Fry');
  await expect(page.getByRole('button', { name: 'Start Bake' })).toBeDisabled();
  await page.getByLabel('Cooking mode').selectOption('Bake');
  await page.getByRole('button', { name: 'Start Bake' }).click();
  await confirm(page);
  await expect(activity(page)).toContainText('Oven target set to 350°F / 177°C.');
});

for (const [name, tag, label] of [
  ['cooktop', 'kitchen-cooktop-card', 'Cooktop'],
  ['microwave', 'kitchen-microwave-card', 'Microwave'],
  ['wall-oven', 'kitchen-wall-oven-card', 'Wall oven'],
]) {
  for (const [viewport, width, height] of [['mobile', 390, 844], ['desktop', 1280, 900]] as const) {
    test(`${label} controls fit at ${viewport} width`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await story(page, `${name}--${viewport}`);
      const card = page.locator(tag);
      await expect(card.getByRole('heading', { name: label })).toBeVisible();
      await expect(page.getByRole('slider')).toHaveCount(0);
      await expect(page.getByRole('switch')).toHaveCount(0);
      await expect(card.locator('img').first()).toHaveJSProperty('complete', true);
      const bounds = await card.boundingBox();
      expect(bounds).not.toBeNull();
      if (!bounds) return;
      for (const button of await card.getByRole('button').all()) {
        const box = await button.boundingBox();
        expect(box).not.toBeNull();
        if (!box) continue;
        expect(box.x).toBeGreaterThanOrEqual(bounds.x);
        expect(box.x + box.width).toBeLessThanOrEqual(bounds.x + bounds.width);
      }
    });
  }
}

test('existing layouts delegate to Home Assistant and can use the bundled countdown', async ({ page }) => {
  await story(page, 'microwave--playground');
  await expect(page.getByRole('heading', { name: 'Microwave' })).toBeVisible();
  await page.evaluate(() => {
    const hass: HomeAssistant = {
      states: {
        door: { state: 'off' }, cycle: { state: 'active' },
        finish: { state: new Date(Date.now() + 30_000).toISOString() },
      },
      async callService() {},
    };
    window.loadCardHelpers = async () => ({
      createCardElement(config) {
        const layout = Object.assign(document.createElement('div'), {
          setConfig() {}, getCardSize: () => 7,
        });
        const countdown = document.createElement('kitchen-microwave-layout-countdown') as LovelaceElement<CountdownConfig>;
        Object.defineProperty(layout, 'hass', { set: (value: HomeAssistant) => { countdown.hass = value; } });
        countdown.setConfig({ door: 'door', machine: 'cycle', finish: 'finish' });
        layout.append(String(config.image), countdown);
        return layout;
      },
    });
    const wrapper = document.querySelector('kitchen-microwave-card') as LovelaceElement<ApplianceConfig>;
    wrapper.setConfig({ picture_elements: { type: 'picture-elements', image: 'Existing illustrated layout' } });
    wrapper.hass = hass;
  });
  await expect(page.getByText('Existing illustrated layout')).toBeVisible();
  await expect(page.getByText('Estimated time left')).toBeVisible();
  await expect.poll(() => page.locator('kitchen-microwave-card').evaluate((card) =>
    (card as LovelaceElement<ApplianceConfig>).getCardSize?.())).toBe(7);
});
