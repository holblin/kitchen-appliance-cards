# Kitchen Appliance Cards

Three Home Assistant dashboard cards in one JavaScript module. Choose the entities from your own appliance integrations in the visual card editor. The cards render locally in the Home Assistant frontend and use Home Assistant actions for controls.

![Preview of the cooktop, microwave, and wall oven cards with sample readings](demo/cards.svg)

## Install

[![Open in Home Assistant Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=holblin&repository=kitchen-appliance-cards&category=plugin)

1. Go to **Settings → Marketplace**, open **Custom repositories**, and add `https://github.com/holblin/kitchen-appliance-cards` with type **Dashboard**. In HACS, choose the equivalent dashboard or plugin category.
2. Install **Kitchen Appliance Cards** and reload the dashboard.
3. Edit a dashboard, choose **Add card**, and select **Kitchen · Cooktop**, **Kitchen · Microwave**, or **Kitchen · Wall oven**. Select the relevant entities and save.

For manual installation, download `kitchen-appliance-cards.js` from the [latest release](https://github.com/holblin/kitchen-appliance-cards/releases/latest), copy it to `config/www`, and add `/local/kitchen-appliance-cards.js` as a **JavaScript module** under dashboard resources. Reload the page after updating the file.

## Cooktop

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

Use Node.js 24. Run `npm test` and `npm run build`. The built file in `dist/` is a standalone module. Serve the repository directory over HTTP and open `demo/` to render all three cards using mock entities. The demo does not contact an appliance or Home Assistant.

Community-maintained and MIT-licensed. See the [Home Assistant dashboard plugin guide](https://contributors.home-assistant.io/marketplace/guides/dashboard/) for Marketplace packaging and catalog details.
