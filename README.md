# Entity Status Card

A compact Home Assistant dashboard card that shows one entity's state in large
type, with an optional active/inactive status line driven by a second entity.
Typical use: a refrigerator temperature with a door open/closed status beneath
it.

> **Status:** early release. Options may change between versions.

## Features

- Large state text, name and icon, each of which can be hidden.
- Optional status line: the card compares a second entity's state to
  `active_state` and shows `active_text` or `inactive_text`, colored to match.
- When the status is active, the icon and name take the active color as well.
- Colors accept CSS values or bare theme names (`red`, `primary`, `green`).
- Tapping the card (or pressing Enter or Space) opens the entity's more-info
  dialog.
- Size, padding and font sizes are configurable.
- Visual editor support in the dashboard card editor.

## Installation

### HACS (custom repository)

1. In HACS, add `https://github.com/wmandra/lovelace-entity-status-card` as a
   custom repository with the dashboard (frontend) category.
2. Install **Entity Status Card** and reload the browser.

### Manual

1. Copy `lovelace-entity-status-card.js` into your `config/www/` folder.
2. Add it as a dashboard resource of type *JavaScript module*:
   `/local/lovelace-entity-status-card.js`.

## Configuration

Minimal:

```yaml
type: custom:entity-status-card
entity: sensor.refrigerator_temperature
```

With a status line:

```yaml
type: custom:entity-status-card
entity: sensor.refrigerator_temperature
name: Refrigerator
status_entity: binary_sensor.refrigerator_door
active_state: "on"
active_text: Door open
inactive_text: Door closed
```

### Options

| Option | Default | Description |
| --- | --- | --- |
| `entity` | required | Entity whose state is displayed and whose more-info opens on tap. |
| `name` | `friendly_name`, then entity id | Label text. |
| `icon` | the entity's icon, else `mdi:information-outline` | Icon override. |
| `status_entity` | none | Entity that drives the status line. Without it no status line is shown. |
| `active_state` | `on` | State of `status_entity` that counts as active. Compared as a string, so quote `"on"` in YAML. |
| `active_text` | `Active` | Status text when active. |
| `inactive_text` | `Inactive` | Status text otherwise. |
| `active_color` | `var(--error-color)` | Color of the status, icon and name when active. |
| `inactive_color` | `var(--success-color)` | Color of the status when inactive. |
| `show_name` | `true` | Show the name. |
| `show_icon` | `true` | Show the icon. |
| `show_status` | `true` | Show the status line (needs `status_entity`). |
| `height` | `97px` | Card height. |
| `padding` | `10px 8px` | Card padding. |
| `state_font_size` | `30px` | Font size of the state. |
| `name_font_size` | `15px` | Font size of the name. |
| `status_font_size` | `14px` | Font size of the status. |

State text uses Home Assistant's own formatting (units, translated states).

### Colors

`active_color` and `inactive_color` accept any CSS color. A bare name such as
`red`, `green` or `primary` is mapped to the theme variable
`var(--red-color)`, `var(--green-color)` or `var(--primary-color)`. Anything
else, such as `#ff0000` or `var(--my-color)`, is used as written.

## Development

The browser tests use Playwright with a stubbed `hass` object:

```sh
pip install playwright
playwright install chromium
python tests/test_card.py
```

## License

[MIT](LICENSE)

---

Developed with the assistance of Claude.ai.
