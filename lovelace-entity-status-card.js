// entity-status-card
// A compact tile that shows an entity's value with an optional status line,
// for example a temperature with an "Open" / "Closed" door indicator.
//
//   type: custom:entity-status-card
//   entity: sensor.xxx             # required: the value to show
//   name: Refrigerator             # default: the entity's friendly name
//   icon: mdi:fridge               # default: the entity's own icon
//   status_entity: binary_sensor.xxx   # optional: drives the status line
//   active_state: "on"             # status entity state that counts as active
//   active_text: Active
//   inactive_text: Inactive
//   show_name: true
//   show_icon: true
//   show_status: true              # also needs status_entity
//   height: 97px                   # appearance values are CSS strings
//   padding: 10px 8px
//   state_font_size: 30px
//   name_font_size: 15px
//   status_font_size: 14px
//   active_color: var(--error-color)
//   inactive_color: var(--success-color)
//
// Colors accept a bare theme color name (red, primary, ...), which maps to
// var(--<name>-color), or any CSS color. Tapping the tile opens the entity's
// more-info dialog.

class EntityStatusCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = {};
    this._hass = undefined;
    this._built = false;
    this._entity = undefined;
    this._statusEntity = undefined;
  }

  setConfig(config) {
    if (!config || !config.entity) {
      throw new Error("entity-status-card: 'entity' is required.");
    }

    this._config = {
      name: undefined,
      icon: undefined,
      status_entity: undefined,
      active_state: "on",
      active_text: "Active",
      inactive_text: "Inactive",
      show_name: true,
      show_icon: true,
      show_status: true,
      height: "97px",
      padding: "10px 8px",
      state_font_size: "30px",
      name_font_size: "15px",
      status_font_size: "14px",
      active_color: "var(--error-color)",
      inactive_color: "var(--success-color)",
      ...config,
    };

    this._build();
    this._update();
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._built) return;

    // hass is set on every state change in the system. Only redraw when one of
    // this card's own entities actually changed.
    const entity = this._getEntity(this._config.entity);
    const statusEntity = this._getEntity(this._config.status_entity);
    if (entity === this._entity && statusEntity === this._statusEntity) return;

    this._update();
  }

  getCardSize() {
    return 2;
  }

  _getEntity(entityId) {
    return entityId && this._hass ? this._hass.states[entityId] : undefined;
  }

  _getDisplayState(entity) {
    if (!entity) return "—";

    // Use Home Assistant's localized state formatter when available.
    if (this._hass && typeof this._hass.formatEntityState === "function") {
      try {
        return this._hass.formatEntityState(entity);
      } catch (e) {
        // Fall back to state + unit if the formatter is unavailable.
      }
    }

    const value = entity.state ?? "—";
    const unit = entity.attributes?.unit_of_measurement;
    return unit ? `${value} ${unit}` : value;
  }

  // Bare color names from the UI color picker (red, primary, ...) map to the
  // theme variable. Anything else (var(...), hex, rgb, ...) is used as given.
  _color(value) {
    const passthrough = ["transparent", "inherit", "currentcolor", "initial", "unset"];
    if (
      typeof value === "string" &&
      /^[a-z]+(-[a-z]+)*$/i.test(value) &&
      !passthrough.includes(value.toLowerCase())
    ) {
      return `var(--${value}-color)`;
    }
    return value;
  }

  // The structure and styles depend only on the config, so they are built once.
  _build() {
    const config = this._config;
    const statusVisible = config.show_status !== false && !!config.status_entity;
    const nameVisible = config.show_name !== false;
    const iconVisible = config.show_icon !== false;

    const areas = [];
    if (iconVisible && nameVisible) {
      areas.push('"icon name"');
    } else if (iconVisible) {
      areas.push('"icon icon"');
    } else if (nameVisible) {
      areas.push('"name name"');
    }

    areas.push('"state state"');
    if (statusVisible) areas.push('"status status"');

    const rows = [];
    if (iconVisible || nameVisible) rows.push("20px");
    rows.push("1fr");
    if (statusVisible) rows.push("10px");

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          min-width: 0;
        }

        ha-card {
          box-sizing: border-box;
          height: ${this._cssValue(config.height, "97px")};
          padding: ${this._cssValue(config.padding, "10px 8px")};
          background: var(--ha-card-background, var(--card-background-color));
          color: var(--primary-text-color);
          border-radius: var(--ha-card-border-radius, 12px);
          box-shadow: var(--ha-card-box-shadow, none);
          border: var(--ha-card-border-width, 0px) solid var(--ha-card-border-color, transparent);
          overflow: hidden;
          cursor: pointer;
        }

        .grid {
          width: 100%;
          height: 100%;
          display: grid;
          grid-template-areas: ${areas.join(" ")};
          grid-template-columns: ${iconVisible && nameVisible ? "24px minmax(0, 1fr)" : "1fr"};
          grid-template-rows: ${rows.join(" ")};
          align-items: center;
          min-width: 0;
        }

        .icon {
          grid-area: icon;
          justify-self: start;
          align-self: center;
          width: 24px;
          height: 24px;
          --mdc-icon-size: 24px;
          margin-left: -3px;
        }

        .name {
          grid-area: name;
          justify-self: start;
          align-self: center;
          min-width: 0;
          margin-left: ${iconVisible ? "-3px" : "0"};
          margin-top: 4px;
          font-size: ${this._cssValue(config.name_font_size, "15px")};
          font-weight: 400;
          line-height: 1.2;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .state {
          grid-area: state;
          justify-self: start;
          align-self: center;
          min-width: 0;
          max-width: 100%;
          font-size: ${this._cssValue(config.state_font_size, "30px")};
          font-weight: 500;
          line-height: 1.1;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .status {
          grid-area: status;
          justify-self: start;
          align-self: end;
          min-width: 0;
          font-size: ${this._cssValue(config.status_font_size, "14px")};
          line-height: 1;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
      </style>

      <ha-card role="button" tabindex="0">
        <div class="grid">
          ${iconVisible ? '<ha-state-icon class="icon"></ha-state-icon>' : ""}
          ${nameVisible ? '<div class="name"></div>' : ""}
          <div class="state"></div>
          ${statusVisible ? '<div class="status"></div>' : ""}
        </div>
      </ha-card>
    `;

    const root = this.shadowRoot;
    this._card = root.querySelector("ha-card");
    this._iconEl = root.querySelector(".icon");
    this._nameEl = root.querySelector(".name");
    this._stateEl = root.querySelector(".state");
    this._statusEl = root.querySelector(".status");

    this._card.addEventListener("click", () => this._showMoreInfo());
    this._card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        this._showMoreInfo();
      }
    });

    this._built = true;
  }

  // Updates text, icon and colors in place.
  _update() {
    const config = this._config;
    const entity = this._getEntity(config.entity);
    const statusEntity = this._getEntity(config.status_entity);
    this._entity = entity;
    this._statusEntity = statusEntity;

    const active = !!statusEntity && statusEntity.state === String(config.active_state);
    const name = config.name ?? entity?.attributes?.friendly_name ?? config.entity;

    this._card.setAttribute("aria-label", name);

    if (this._iconEl) {
      // An explicit icon wins, otherwise the entity's own icon, otherwise a generic one.
      this._iconEl.hass = this._hass;
      this._iconEl.stateObj = entity;
      this._iconEl.icon = config.icon ?? (entity ? undefined : "mdi:information-outline");
      this._iconEl.style.color = active
        ? this._color(config.active_color)
        : "var(--state-icon-color)";
    }

    if (this._nameEl) {
      this._nameEl.textContent = name;
      this._nameEl.style.color = active
        ? this._color(config.active_color)
        : "var(--secondary-text-color)";
    }

    this._stateEl.textContent = this._getDisplayState(entity);

    if (this._statusEl) {
      this._statusEl.textContent = active ? config.active_text : config.inactive_text;
      this._statusEl.style.color = this._color(
        active ? config.active_color : config.inactive_color
      );
    }
  }

  _showMoreInfo() {
    this.dispatchEvent(
      new CustomEvent("hass-more-info", {
        detail: { entityId: this._config.entity },
        bubbles: true,
        composed: true,
      })
    );
  }

  _cssValue(value, fallback) {
    // Values are intended to be simple CSS lengths supplied in dashboard YAML.
    return typeof value === "string" && value.trim() ? value : fallback;
  }

  static getConfigForm() {
    return {
      schema: [
        // Entity
        {
          name: "entity",
          required: true,
          selector: {
            entity: {}
          }
        },
        {
          name: "name",
          selector: {
            text: {}
          }
        },
        {
          name: "icon",
          selector: {
            icon: {}
          }
        },

        // Status
        {
          name: "status_entity",
          selector: {
            entity: {}
          }
        },
        {
          name: "active_state",
          selector: {
            text: {}
          }
        },
        {
          name: "active_text",
          selector: {
            text: {}
          }
        },
        {
          name: "inactive_text",
          selector: {
            text: {}
          }
        },

        // Display
        {
          name: "show_name",
          selector: {
            boolean: {}
          }
        },
        {
          name: "show_icon",
          selector: {
            boolean: {}
          }
        },
        {
          name: "show_status",
          selector: {
            boolean: {}
          }
        },

        // Appearance
        {
          type: "expandable",
          name: "appearance",
          title: "Appearance",
          flatten: true,
          schema: [
            {
              name: "height",
              selector: {
                text: {}
              }
            },
            {
              name: "padding",
              selector: {
                text: {}
              }
            },
            {
              name: "state_font_size",
              selector: {
                text: {}
              }
            },
            {
              name: "name_font_size",
              selector: {
                text: {}
              }
            },
            {
              name: "status_font_size",
              selector: {
                text: {}
              }
            },
            {
              name: "active_color",
              selector: {
                ui_color: {}
              }
            },
            {
              name: "inactive_color",
              selector: {
                ui_color: {}
              }
            }
          ]
        }
      ]
    };
  }

  static getStubConfig() {
    return {
      entity: "",
      name: "Entity Status",
      active_state: "on",
      active_text: "Active",
      inactive_text: "Inactive",
      show_name: true,
      show_icon: true,
      show_status: true
    };
  }
}

if (!customElements.get("entity-status-card")) {
  customElements.define("entity-status-card", EntityStatusCard);
}

window.customCards = window.customCards || [];
window.customCards.push({
  type: "entity-status-card",
  name: "Entity Status Card",
  description: "Displays an entity value with an optional status indicator."
});
