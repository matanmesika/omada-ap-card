# Omada AP Card

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=matanmesika&repository=omada-ap-card&category=plugin)
[![Release](https://img.shields.io/github/v/release/matanmesika/omada-ap-card)](https://github.com/matanmesika/omada-ap-card/releases/latest)

A Home Assistant dashboard card for a **TP-Link Omada access point** (through the [TP-Link Omada Open API](https://github.com/bullitt186/ha-omada-open-api) integration). It shows CPU and RAM rings, the access point's connection, its Wi-Fi networks and radios with their switches, the clients per network and band, radio load, firmware with a check for updates, and Locate and Restart buttons.

Everything is found automatically: add the card and pick your access point (or let it find the only one).

## Screenshots

| Wi-Fi | System |
| :---: | :---: |
| ![Wi-Fi tab](docs/ap-wifi.svg) | ![System tab](docs/ap-system.svg) |

## Features

**Header:** the access point's name, its firmware and uptime (tap either to open it), and an *Online* pill that shows whether the controller can reach it. Tap the logo for its device page in Settings, and the picture for the controller (set its address in the editor).

**Rings:** CPU and RAM, the same size side by side and coloured by load with your theme's colours, with the traffic right now under them (↓ download under CPU, ↑ upload under RAM).

**Overview:** status, how long it has been connected, its LAN address and the speed now.

**Wi-Fi:** the networks (Wi-Fi, IoT, Guest; the network's own name shows on hover) with their switches; a **Passwords** row once the integration has SSID password sensors (not released yet, see Requirements), hidden until you tap it: the network, the password with a Copy button and a QR code to scan, drawn in the card itself; the radios with their switches (2.4 and 5 GHz, and the 6 GHz and second 5 GHz radios of Wi-Fi 6E / 7 and tri-band access points such as the EAP773), how much airtime each band uses and the interference on it.

**Clients:** all clients (tap for a list of connected devices, grouped by network, each of which can be told to reconnect), then per network (Wi-Fi, IoT, Guests: tap one for the devices on that network only) and per band.

**System:** the status light, Locate (blinks the light) and Restart (tap twice), **Schedules**, and, last, the firmware: tap it for its update, or **Check for updates** next to it (it becomes **Install update**, tapped twice, when one is waiting).

**Schedules:** under System. Restart the access point, or install its firmware update, on the days and at the time you pick (no days means once, at the next time it comes round). A firmware update schedule runs only when an update is waiting. Each schedule can be switched off and on, changed or deleted (tap the bin twice) from the list.

**Look:** colours, borders and radius come from your theme (on a dark theme the accent is a lighter teal, so it stays readable); everything you can tap glows on hover. Labels shrink a little rather than being cut off. The router and access point cards on one page take the same height so they line up. Set `--netcard-accent` in a theme or card-mod to change the accent.

## Installation

### HACS (recommended)

1. Open HACS, then the three-dot menu → **Custom repositories**.
2. Add `https://github.com/matanmesika/omada-ap-card` with the type **Dashboard**.
3. Install **Omada AP Card** and reload the browser.

### Manual

Copy `dist/omada-ap-card.js` to `/config/www/` and add `/local/omada-ap-card.js` as a JavaScript module under **Settings → Dashboards → Resources**.

## Configuration

Add the card from the dashboard editor (search for *Omada AP Card*) or in YAML:

```yaml
type: custom:omada-ap-card
device_id: 0123456789abcdef0123456789abcdef   # optional: the access point; found automatically when there is one
url: https://192.168.0.2:8043                 # optional: controller page opened from the picture
name: Access point                            # optional: the title (default: the model)
section: overview                             # optional: overview | wifi | clients | system
```

| Option | Default | What it does |
| --- | --- | --- |
| `device_id` | the access point found | Which access point to show. |
| `url` | none | The page the picture opens. |
| `name` | the model | The card's title. |
| `section` | `overview` | The tab shown first. |
| `schedule_tag` | `access_point` | The tag the card's schedules carry in the Scheduler, so it lists only its own. Give each card its own tag when you have more than one access point. |
| `entities` | found automatically | Override one of the entities the card found, by its role (for example `ip: sensor.my_ap_address`). |

## Requirements

- The [TP-Link Omada Open API](https://github.com/bullitt186/ha-omada-open-api) integration, with a running Omada controller.
- Optional, for the Passwords row: SSID password sensors in the TP-Link Omada Open API integration. No release of the integration has them yet (they are proposed in [bullitt186/ha-omada-open-api#303](https://github.com/bullitt186/ha-omada-open-api/pull/303)); until then the card simply shows no Passwords row.
- Optional: the [Scheduler](https://github.com/nielsfaber/scheduler-component) integration, for Schedules.

## Licence

MIT. TP-Link and Omada are trademarks of TP-Link, and this card is not made by or affiliated with TP-Link.
