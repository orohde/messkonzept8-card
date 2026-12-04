# Messkonzept 8 Card

A Home Assistant dashboard card that shows the power flow of a **two-meter cascade**: grid, meter Z1, heat pump, meter Z2, PV, battery, household and further consumers – in one picture, with both meters on the line where they really sit.

*Deutsch: [README.de.md](README.de.md)* · Website: [worldgate.de](https://worldgate.de/en/messkonzept-8-card/)

![PV feeding the heat pump: Z2 pushes surplus back towards the heat pump, the grid delivers nothing](docs/card-pv-heats-en.png)

## What is "Messkonzept 8"?

*Messkonzept* is German for "metering concept". German grid operators number the permitted ways to wire meters, and number 8 is commonly the **cascade** used when a heat pump runs on its own, cheaper tariff next to a household with PV:

```
grid ── Z1 ──┬── heat pump
             └── Z2 ──┬── PV, battery
                      └── household, wallboxes, …
```

- **Z1** sits at the grid connection and counts in both directions.
- The **heat pump** branches off behind Z1. It has no meter of its own.
- **Z2** sits behind that branch and counts the household, including PV and battery.

The heat pump's consumption is therefore a difference: **heat pump = Z1 − Z2**. The numbering differs between grid operators; what matters for this card is the wiring, not the number. It fits any setup where one consumer sits between two meters in a row.

Ordinary power-flow cards know one grid meter only. With a cascade you end up with two cards that contradict each other, or with a heat pump that is invisible. This card draws the cascade as it is.

## What it shows

- **Both meters** as elements on the line, each with its current power.
- **Animated flows** whose colour tells where the power comes from: grid, PV, battery or a mix.
- **Rings** around heat pump, household and consumers showing what their power currently consists of.
- **Battery** with state of charge and "charging" / "discharging".
- **Further consumers** behind Z2, for example wallboxes, as many as you like.
- **Today's import and export** next to the grid symbol (optional).
- **Key figures** below the diagram: total consumption, self-sufficiency, share of own power in the heat pump, PV self-consumption.
- A tap on any element opens the history of its sensor.
- German and English, following the language set in Home Assistant.
- A visual editor – no YAML needed.

![Summer noon: PV charges the battery and a wallbox, the rest is exported](docs/card-summer-en.png)

![Winter evening: the car is charging, almost everything comes from the grid](docs/card-winter-en.png)

## Installation

### Marketplace (Home Assistant 2026.11 and later) or HACS

[![Open in Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=orohde&repository=messkonzept8-card&category=plugin)

1. Open **Settings → Marketplace** (older versions: HACS).
2. Choose **Add from link** (HACS: *Custom repositories*) and enter `orohde/messkonzept8-card`, type *Dashboard*.
3. Install **Messkonzept 8 Card** and reload the browser.

### By hand

1. Copy `messkonzept8-card.js` to `/config/www/`.
2. Under **Settings → Dashboards → Resources** add `/local/messkonzept8-card.js?v=1` as *JavaScript module*.
3. After every update raise the number behind `?v=`, otherwise the browser keeps the old file for up to a month.

Then add the card **Messkonzept 8** to a dashboard. In a sections view it looks best in a section two columns wide.

## Configuration

Everything can be set in the visual editor. As YAML:

```yaml
type: custom:messkonzept8-card
z1:
  entity: sensor.grid_power          # meter at the grid connection
  caption: Supplier A                # optional line below the meter
z2:
  entity: sensor.household_power     # meter behind the heat pump branch
  caption: Supplier B
heat_pump:
  entity: sensor.heat_pump_power     # optional, otherwise Z1 − Z2
pv:
  entity: sensor.pv_power
battery:
  entity: sensor.battery_power
  soc: sensor.battery_soc
grid:
  import_today: sensor.grid_import_today
  export_today: sensor.grid_export_today
consumers:
  - entity: sensor.wallbox_power
    name: Wallbox
    icon: mdi:ev-station
```

Only two of the three values Z1, Z2 and heat pump are needed; the third is calculated.

### Signs

The card expects:

| Value | Positive means |
|---|---|
| Z1, Z2 | power flows from the grid towards the house (import) |
| Battery | discharging |
| PV, heat pump, consumers | power produced / consumed |

If a sensor delivers the opposite sign, set `invert: true` on that entry. Units W, kW and MW are recognised; the daily totals accept Wh, kWh and MWh.

### All options

| Option | Default | Meaning |
|---|---|---|
| `title` | – | Heading above the diagram |
| `z1.entity`, `z2.entity` | – | Power sensors of the two meters |
| `z1.invert`, `z2.invert` | `false` | Flip the sign |
| `z1.name`, `z2.name` | `Z1`, `Z2` | Text inside the meter |
| `z1.caption`, `z2.caption` | – | Line below the meter, e.g. the supplier |
| `heat_pump.entity` | – | Power sensor; without it Z1 − Z2 |
| `heat_pump.name`, `.icon` | | Label and icon |
| `pv.entity`, `pv.name` | – | PV power |
| `battery.entity`, `.invert`, `.soc`, `.name` | – | Battery power and state of charge |
| `grid.name` | `Grid` | Label of the grid symbol |
| `grid.import_today`, `grid.export_today` | – | Energy sensors for today's totals |
| `consumers` | `[]` | List of `entity`, `name`, `icon`, `invert`, `color` |
| `zones.a`, `zones.b` | | Headings of the two shaded areas |
| `kilo_threshold` | `1000` | From this many watts on, values are shown in kW |
| `max_power` | `10000` | Power at which a line reaches full width |
| `min_power` | `15` | Values below count as zero |
| `show_stats` | `true` | Key figures below the diagram |
| `stretch` | `true` | Wide cards are filled completely: up to 820 px the diagram grows as a whole, beyond that only the distances are stretched |
| `colors` | | `grid`, `export`, `pv`, `battery`, `heat_pump`, `home` as hex values |

## How it is calculated

All values are **momentary power**, taken from your sensors at that instant. With the signs above (battery charging is negative, PV never below zero):

**The cascade**

- Heat pump = Z1 − Z2, if it has no sensor of its own. In the same way Z2 = Z1 − heat pump or Z1 = Z2 + heat pump if one of the meters is missing.

**Behind Z2**

- Household = Z2 + PV + battery − listed consumers, never below zero. The household is "the rest": everything behind Z2 that you have not listed separately.
- The line behind Z2 is calculated section by section: what arrives through Z2, plus what PV and battery feed in at their junction, minus what each consumer takes at its junction. That is why each section can have a different width, direction and colour.

**Where the power comes from (rings and colours)**

- Behind Z2 there are three possible sources: grid = Z2 if positive, PV, and battery if discharging. Household and consumers get these in proportion, e.g. 1 kW through Z2 and 3 kW PV gives 25 % grid and 75 % PV for everything behind Z2.
- The heat pump has two possible sources: grid = Z1 if positive, and own power = whatever the household pushes *back* through Z2 (Z2 negative). The own share is split between PV and battery in the proportion in which they are currently supplying.

**Key figures**

- Total consumption = heat pump + household + listed consumers. Charging the battery does not count as consumption.
- Self-sufficiency now = 1 − grid import ÷ total consumption.
- Heat pump from own power = own power reaching the heat pump ÷ heat pump power.
- PV self-consumed = 1 − grid export ÷ PV power.

Two honest remarks: electricity carries no labels, so the split into sources is a proportional calculation, not a measurement. And the meters show the amount without a sign – the direction is given by the moving dots and the colour. So Z2 can show a larger number than Z1: then the household is pushing PV power back through Z2 into the heat pump while the grid delivers the rest.

## Notes

- Values below `min_power` are treated as zero, so that sensor noise does not draw flows.
- Whether your battery can supply the heat pump depends on where its control meter sits. If it regulates on Z2, it will never discharge for the heat pump – the card then shows exactly that.
- The card has no dependencies and needs no build step: one JavaScript file.

## License

MIT – see [LICENSE](LICENSE).
