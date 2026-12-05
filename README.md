# Kitchen Appliance Cards

Three independent Home Assistant dashboard cards in one installable package. Add just the card you need. Each card reads entities from the integration you configure for that appliance and uses Home Assistant actions for its controls.

## Reference appliances and integrations

| Card | Brand and reference model | Integration that provides the data |
| --- | --- | --- |
| Cooktop | Samsung **NZ30K7880US/AA**, 30-inch Flex Zone induction cooktop | [LocalThings](https://github.com/mbillow/localthings/tree/main) (`localthings`, upstream `main`). Provides burner power, residual heat, activity, lock, and timer entities when supported. |
| Microwave | Samsung **ME21DG6300SRAA**, 2.1 cu. ft. over-the-range microwave | [LocalThings](https://github.com/mbillow/localthings/tree/main) (`localthings`, upstream `main`). Provides door and cooking state, estimated finish, power, and the optional Stop, lamp, and vent controls. |
| Wall oven | GE Profile **PKS7000SN4SS**, sold as **PKS7000SNSS** | [GE Home Appliances (SmartHQ) by simbaja](https://github.com/simbaja/ha_gehome/tree/master) (`ge_home`, upstream `master`). Provides the `water_heater` oven entity, Remote Enable, and optional timer, probe, light, and settings entities. Choose the linked `ge_home` integration for the controls in this card. |

The Samsung reference models were identified from matching LocalThings hardware reports. The cooktop report identifies [NZ30K7880US](https://github.com/mbillow/localthings/issues/508) and the microwave report identifies [ME21DG6300SR](https://github.com/mbillow/localthings/issues/137). Check your appliance's model label and entity list before configuring a card. Other models can work if they expose the same entities and fit the card's layout.

## Install

[![Open in Home Assistant Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=holblin&repository=kitchen-appliance-cards&category=plugin)

1. Install and configure the integration for your appliance. In **Settings → Devices & services**, open the device and check which entities it exposes. Enable any optional entities you want to use.
2. Go to **Settings → Marketplace**, open **Custom repositories**, and add `https://github.com/holblin/kitchen-appliance-cards` with type **Dashboard**. In HACS, choose the equivalent dashboard or plugin category.
3. Install **Kitchen Appliance Cards** and reload the dashboard.
4. Edit a dashboard, choose **Add card**, and select **Kitchen · Cooktop**, **Kitchen · Microwave**, or **Kitchen · Wall oven**. Select the relevant entities and save. You can add one card, multiple cards, or multiple instances of the same card.

Install the [latest release](https://github.com/holblin/kitchen-appliance-cards/releases/latest) for normal use. The [`main` branch](https://github.com/holblin/kitchen-appliance-cards/tree/main) has the source and latest documentation. For manual installation, copy the release's `kitchen-appliance-cards.js` into `config/www`, add `/local/kitchen-appliance-cards.js` as a **JavaScript module** under dashboard resources, and reload the page.

### Keep an existing picture-elements layout

To migrate an existing appliance graphic without rebuilding it, edit the new card in YAML and put the complete existing `picture-elements` card under `picture_elements`. Keep any separate pop-ups or linked controls in the same dashboard view. Home Assistant renders the artwork and elements using their original configuration.

```yaml
type: custom:kitchen-microwave-card
picture_elements:
  type: picture-elements
  image: /local/microwave.png
  elements:
    - type: custom:kitchen-microwave-layout-countdown
      door: binary_sensor.microwave_door
      machine: sensor.microwave_machine_state
      finish: sensor.microwave_estimated_finish
      style:
        left: 36%
        top: 38%
```

The `kitchen-microwave-layout-countdown` element is included in the Marketplace module. Other custom elements in an imported layout still need the dashboard resources they use.

## Cooktop

| Samsung NZ30K7880US/AA | Cooktop card preview |
| :---: | :---: |
| <img width="320" alt="Samsung NZ30K7880US/AA induction cooktop" src="https://images.samsung.com/is/image/samsung/p6pim/us/nz30k7880us-aa/gallery/us-30-smart-induction-cooktop-in-stainless-steel-nz30k7880us-aa-550873832?wid=560"> | <img width="320" alt="Cooktop card showing four positions and a residual heat warning" src="demo/cooktop-card.svg"> |
| [Product photo and specifications · Samsung](https://www.samsung.com/us/cooking-appliances/cooktops/induction-30-built-in-induction-cooktop-with-flex-cookzone-in-stainless-steel-sku-nz30k7880us-aa/) | Sample entity readings |

The graphic fits a four-position induction layout with a split Flex Zone on the left. Assign each power and residual-heat sensor to its verified physical position. Sensor numbering varies by appliance. The cooktop card monitors heat and can operate an optional cooktop work light and vent.

```yaml
type: custom:kitchen-cooktop-card
zone_1: sensor.cooktop_rear_left_power
zone_2: sensor.cooktop_front_left_power
zone_3: sensor.cooktop_center_power
zone_4: sensor.cooktop_right_power
hot_4: binary_sensor.cooktop_right_hot
activity: binary_sensor.cooktop_active
```

## Microwave

| Samsung ME21DG6300SRAA | Microwave card preview |
| :---: | :---: |
| <img width="320" alt="Samsung ME21DG6300SRAA stainless steel over-the-range microwave" src="https://images.samsung.com/is/image/samsung/p6pim/us/me21dg6300sraa/gallery/us-me7500d-me21dg6300srac-me21dg6300sraa-554816955?wid=560"> | <img width="320" alt="Microwave card showing a countdown in the door and lamp and vent controls" src="demo/microwave-card.svg"> |
| [Product photo and specifications · Samsung](https://www.samsung.com/us/microwaves/over-the-range/2-1-cu-ft-over-the-range-microwave-with-wi-fi-in-fingerprint-resistant-stainless-steel-sku-me21dg6300sraa/) | Sample entity readings |

The graphic opens and closes with a binary door sensor. The countdown uses a valid finish timestamp and refreshes once a second during cooking. Its accuracy depends on how closely the integration reports the device's remaining time. Stop appears on the door during an active or paused cycle and asks for confirmation.

```yaml
type: custom:kitchen-microwave-card
door: binary_sensor.microwave_door
machine: sensor.microwave_machine_state
finish: sensor.microwave_estimated_finish
power: sensor.microwave_power
stop: button.microwave_stop
lamp_level: select.microwave_lamp_level
fan: fan.microwave_vent
```

The `door` binary sensor should report `on` for open. A `machine` sensor may report `active`, `cooking`, `pause`, `paused`, or `idle`. A running binary sensor can also be used, with `on` treated as cooking. The optional `lamp_level` selector uses the LocalThings `off` / `low` / `high` options and toggles between off and high. A `lamp` light entity can be used instead. The optional `fan` button implements the four-speed cycle 0% → 100% → 75% → 50% → 25% → 0%.

## Wall oven

| GE Profile PKS7000SNSS | Wall oven card preview |
| :---: | :---: |
| <img width="270" alt="GE Profile PKS7000SNSS stainless steel wall oven" src="https://images.salsify.com/image/upload/s--8PVjc_ji--/otgtiio1f3aktztrilvr.jpg"> | <img width="270" alt="Wall oven card showing temperatures in Fahrenheit and Celsius while baking" src="demo/oven-card.svg"> |
| [Product photo and specifications · GE Appliances](https://products.geappliances.com/appliance/gea-specs/PKS7000SNSS/support) | Sample entity readings |

The display shows Fahrenheit and Celsius together. The **Cook** dialog offers a Fahrenheit control for compatible GE Home ovens and the gear opens optional settings. The oven entity in this GE Home integration uses Home Assistant's `water_heater` domain. Select the oven and its Remote Enable sensor before opting in to heating actions.

```yaml
type: custom:kitchen-wall-oven-card
oven: water_heater.wall_oven
status: sensor.oven_status
remote: binary_sensor.oven_remote_enabled
timer: sensor.oven_cook_time_left_seconds
lamp: select.oven_light
ge_home_controls: true
```

For compatible GE Home ovens, the card can start Bake at the chosen temperature, then change the running temperature or switch modes using the oven's current target. Starts from idle in other modes, cook duration, and delayed start are set at the oven. Remote heat actions require confirmation. Heat controls are opt-in. The card checks live mode, Remote Enable, and the reported temperature bounds before sending a temperature command. Compatibility depends on the entities and capabilities of the installed integration.

## Development

[Open Storybook](https://holblin.github.io/kitchen-appliance-cards/) to try the cooktop, microwave, and wall oven. Each **Simulator** story has labeled controls below the appliance for changing its state. The controls and widget stay in sync, and **Appliance activity** shows what the widget does. Use the viewport picker to try phone and desktop widths. The simulators run in the browser with sample data.

The **Playground**, **Mobile**, and **Desktop** stories expose Home Assistant inputs for integration testing. In **Controls**, edit **Bindings** to change the card configuration and **Entities** to change simulated states and attributes. **Home Assistant output** shows service calls and entity-detail events sent to a local mock.

Use Node.js 24 to develop locally.

```sh
npm ci
npm run storybook
npm run typecheck
npm test
npm run build
npm run build-storybook
npx playwright install chromium
npm run test:storybook
```

Vite packages the TypeScript web components, appliance graphics, and BEM styles as a single Home Assistant module at `dist/kitchen-appliance-cards.js`. Commit the rebuilt file with card changes. GitHub Actions checks the bundle, runs the unit and browser tests, and deploys Storybook from `main` after the checks pass.

Community-maintained and MIT-licensed. See the [Home Assistant dashboard plugin guide](https://contributors.home-assistant.io/marketplace/guides/dashboard/) for Marketplace packaging and catalog details.
