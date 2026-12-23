// omada-ap-card.js — a Home Assistant card for a TP-Link Omada access point (TP-Link Omada Open API integration).
(() => {
const CARD_VERSION = '1.1.4';
const STYLE = `
  /* Colours, surfaces, borders, corners and font come from the HA theme; the fallbacks only apply when the theme has none.
     The accent can be set from the theme with --netcard-accent. */
  :host { --rp-accent: var(--netcard-accent, #0c5c5c); --rp-ok: var(--success-color, #3fb950); --rp-warn: var(--warning-color, #f0a530); --rp-danger: var(--error-color, #e5484d); --rp-text: var(--primary-text-color); --rp-muted: var(--secondary-text-color); --rp-line: var(--ha-card-border-color, var(--divider-color)); --rp-bw: var(--ha-card-border-width, 1px); --rp-fill: var(--frosted-glass-control-surface, color-mix(in srgb, var(--primary-text-color) 6%, transparent)); --rp-r: calc(var(--ha-card-border-radius, 24px) - 10px); }
  ha-card { position: relative; overflow: hidden; padding: 0; container-type: inline-size; font-family: var(--ha-font-family-body, inherit); }
  .toggle { width: 46px; height: 26px; flex: none; position: relative; border: 0; border-radius: 999px; background: var(--rp-fill); outline: var(--rp-bw) solid var(--rp-line); cursor: pointer; transition: background .2s, box-shadow .2s; }
  .toggle::after { content: ''; position: absolute; top: 3px; inset-inline-start: 3px; width: 20px; height: 20px; border-radius: 50%; background: var(--rp-muted); transition: inset-inline-start .2s, background .2s; }
  .toggle[aria-pressed=true] { background: var(--rp-accent); outline-color: var(--rp-accent); }
  .toggle[aria-pressed=true]::after { inset-inline-start: 23px; background: var(--text-primary-color, #fff); }
  /* Header: logo tile, the device name and its firmware under it, like the author's other cards. */
  .head { display: flex; align-items: center; gap: 12px; padding: 16px 18px 0; min-width: 0; }
  .head .badge { flex: none; width: 40px; height: 40px; border-radius: var(--card-badge-radius, 10px); display: grid; place-items: center; background: var(--rp-accent); box-shadow: 0 2px 10px color-mix(in srgb, var(--rp-accent) 45%, transparent); }
  .head .badge ha-icon { color: #fff; --mdc-icon-size: 26px; }
  .head .badge img { display: block; width: 82%; height: 82%; object-fit: contain; }
  .head .badge.logo { background: #fff; box-shadow: none; }
  .head .badge img[hidden], .head .badge ha-icon[hidden] { display: none; }
  .head .ttl { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .head .ttl b, .head .ttl small { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .head .title { font-size: var(--card-title-size, 1.1rem); font-weight: var(--card-title-weight, 500); }
  .head small { font-size: var(--card-sub-size, .85rem); color: var(--rp-muted); }
  .head .pill { flex: none; display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; color: var(--rp-ok); background: color-mix(in srgb, var(--rp-ok) 14%, transparent); cursor: pointer; }
  .head .pill ha-icon { --mdc-icon-size: 16px; }
  /* Parts of the line under the name open their entity. */
  .lnk { cursor: pointer; border-radius: 6px; padding: 0 2px; transition: background .15s, box-shadow .15s; }
  .lnk:hover { background: color-mix(in srgb, var(--rp-accent) 16%, transparent); }
  .head .pill.danger { color: var(--rp-danger); background: color-mix(in srgb, var(--rp-danger) 14%, transparent); }
  .head .pill[hidden] { display: none; }
  /* Fixed height: the card never changes size when you switch sections. */
  .hero { flex: none; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); align-items: center; gap: 12px; }
  /* The photo keeps its proportions at any card width: a fixed-height frame, the picture contained inside it. */
  .board { position: relative; width: 100%; max-width: 260px; height: 170px; justify-self: center; display: grid; place-items: center; border-radius: 18px; }
  .board img[hidden] { display: none; }
  .board ha-icon { color: var(--rp-accent); --mdc-icon-size: 72px; }
  .board ha-icon[hidden] { display: none; }
  /* Two equal columns: the rings stay the same size whatever the text under them (a long line wraps at its separator). */
  .gauges { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .gauge { position: relative; display: grid; align-content: start; justify-items: center; min-width: 0; cursor: pointer; }
  .gauge svg { width: 100%; max-width: 132px; overflow: visible; }
  .gauge .track { fill: none; stroke: var(--rp-fill); stroke-width: 9; stroke-linecap: round; }
  .gauge .arc { fill: none; stroke: var(--rp-accent); stroke-width: 9; stroke-linecap: round; transition: stroke-dashoffset .6s ease, stroke .3s; }
  /* The rings take the colour of how much is used: green, then orange, then red (theme colours). */
  .gauge.ok .arc { stroke: var(--rp-ok); }
  .gauge.warn .arc { stroke: var(--rp-warn); }
  .gauge.danger .arc { stroke: var(--rp-danger); }
  .gauge .val { font-size: 22px; font-weight: 800; fill: var(--rp-text); text-anchor: middle; dominant-baseline: middle; }
  .gauge .unit { font-size: 11px; font-weight: 600; fill: var(--rp-muted); text-anchor: middle; }
  .gauge .lbl { margin-top: -6px; font-size: 13px; font-weight: 700; letter-spacing: .5px; }
  .gauge .sub { max-width: 100%; font-size: 12px; line-height: 1.25; color: var(--rp-muted); text-align: center; }
  .tabs { flex: none; display: grid; grid-template-columns: repeat(var(--n, 4), auto); justify-content: stretch; gap: 4px; padding: 4px; border-radius: var(--rp-r); background: var(--rp-fill); }
  .tabs button { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 8px 6px; min-width: 0; white-space: nowrap; border: 0; border-radius: max(4px, calc(var(--rp-r) - 4px)); color: var(--rp-muted); background: transparent; font: inherit; font-size: 14px; cursor: pointer; }
  .tabs button ha-icon { --mdc-icon-size: 18px; }
  .tabs button.active { background: var(--pick-bg); color: var(--pick-fg); box-shadow: var(--pick-ring); font-weight: 600; }
  /* Narrow cards: only the open tab keeps its label. */
  /* Narrow card: every tab keeps its name, under its icon and a little smaller, so all of them fit. */
  @container (max-width: 440px) { .tabs { grid-template-columns: repeat(var(--n, 4), minmax(0, 1fr)); } .tabs button { flex-direction: column; gap: 2px; padding: 6px 2px; font-size: 11px; } .tabs button .lbl { max-width: 100%; overflow: hidden; text-overflow: ellipsis; } .tabs button.active { grid-column: span 1; } }
  .act { display: flex; align-items: center; gap: 10px; min-width: 0; padding: 7px 10px; border: var(--rp-bw) solid var(--rp-line); border-radius: var(--rp-r); background: transparent; color: var(--rp-text); font: inherit; text-align: start; cursor: pointer; transition: background .2s, border-color .2s; }
  .act ha-icon { flex: none; color: var(--rp-accent); --mdc-icon-size: 20px; }
  .act span { display: flex; flex-direction: column; min-width: 0; }
  .act b { font-size: 14px; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .act small { font-size: 12px; line-height: 1.25; color: var(--rp-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .act.wide { grid-column: span 2; }
  .act.armed { border-color: var(--rp-accent); background: color-mix(in srgb, var(--rp-accent) 16%, transparent); }
  .act.armed small { color: var(--rp-accent); font-weight: 600; }
  .act.running ha-icon { animation: rp-spin 1.2s linear infinite; }
  /* Like the author's other cards: an outline like the lines under it, filled with the accent only while it runs. */
  .act.running, .act.running:disabled { opacity: 1; border-color: var(--rp-accent); background: var(--rp-accent); color: var(--text-primary-color, #fff); }
  .act.running ha-icon, .act.running small { color: var(--text-primary-color, #fff); }
  .act:disabled { cursor: default; opacity: .55; }
  @keyframes rp-spin { to { transform: rotate(360deg); } }
  .rows { flex: 1; min-height: 0; display: grid; grid-template-columns: 1fr 1fr; grid-auto-rows: min-content; align-content: start; gap: 8px; overflow-y: auto; overscroll-behavior: auto; scrollbar-width: none; padding: 10px 6px 12px; margin: -10px -6px -12px; } /* room for the hover glow, which a scrolling box would cut */
  .rows::-webkit-scrollbar { display: none; }
  /* A small heading over a group of tiles inside a section. */
  .grp { grid-column: 1 / -1; margin: 6px 2px -2px; font-size: 11px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--rp-muted); }
  .grp:first-child { margin-top: 0; }
  /* A row of small tiles (the router's ports), each one opens its entity. */
  .chips { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(var(--c, 5), minmax(0, 1fr)); gap: 8px; }
  .tile.chip { flex-direction: column; align-items: center; justify-content: center; gap: 0; padding: 6px 4px; text-align: center; }
  .tile.chip > span { display: block; max-width: 100%; }
  .tile.chip .k { font-size: 11px; }
  .tile.chip .v { font-size: 13px; }
  /* Tiles a little smaller inside the sections, in proportion to the card. */
  :host .tile, :host .act { padding: 5px 9px; gap: 8px; }
  :host .tile ha-icon, :host .act ha-icon { --mdc-icon-size: 18px; }
  /* Switches in proportion to the smaller tiles. */
  :host .toggle { width: 34px; height: 20px; }
  :host .toggle::after { top: 3px; width: 14px; height: 14px; }
  :host .toggle[aria-pressed=true]::after { inset-inline-start: 17px; }
  .tile .chev { margin-inline-start: auto; color: var(--rp-muted); --mdc-icon-size: 18px; }
  /* Pop-up: smaller than the card, on the theme's glass, with a Back button; the page keeps scrolling. */
  .pop { position: absolute; inset: 64px 12px 12px; z-index: 3; display: flex; flex-direction: column; gap: 10px; padding: 12px; border: var(--rp-bw) solid var(--rp-line); border-radius: var(--rp-r); background: var(--card-popup-background, color-mix(in srgb, var(--ha-card-background, var(--card-background-color, #1c1c1c)) 90%, transparent)); -webkit-backdrop-filter: var(--card-popup-backdrop-filter, blur(10px)); backdrop-filter: var(--card-popup-backdrop-filter, blur(10px)); box-shadow: 0 14px 40px rgba(0,0,0,.45); }
  .pop[hidden] { display: none; }
  /* Every pop-up sits in the middle of the card, each at its own size, and keeps one size while it is open. A pop-up that always shows the same things is just big
     enough to show them without scrolling; a list (Connected devices) has one fixed size and scrolls inside only when
     it is longer. Never bigger than the card. */
  :host .pop { top: 50%; bottom: auto; max-height: calc(100% - 24px); box-sizing: border-box; transform: translateY(-50%); animation: net-pop-in .22s ease-out; }
  @keyframes net-pop-in { from { opacity: 0; } to { opacity: 1; } } /* a fade only: nothing grows or moves after it appears */
  :host .pop-list { flex: 0 1 auto; }
  :host .pop[data-pop="clients"] { height: min(calc(100% - 24px), 380px); }
  :host .pop[data-pop="clients"] .pop-list { flex: 1 1 auto; }
  .pop-head { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .pop-head b { font-size: 15px; }
  .pop-head small { margin-inline-start: auto; color: var(--rp-muted); font-size: 12px; white-space: nowrap; }
  .back { display: inline-flex; align-items: center; gap: 2px; min-height: 34px; margin-inline-start: -6px; padding: 4px 12px 4px 4px; border: 0; border-radius: 999px; color: color-mix(in srgb, var(--rp-accent) 55%, var(--primary-text-color)); background: color-mix(in srgb, var(--rp-accent) 13%, transparent); font: inherit; font-weight: 600; cursor: pointer; }
  .back:hover { background: color-mix(in srgb, var(--rp-accent) 22%, transparent); }
  .back ha-icon { --mdc-icon-size: 22px; }
  .pop .rc { flex: none; margin-inline-start: auto; padding: 4px 10px; border: var(--rp-bw) solid var(--rp-line); border-radius: 999px; background: transparent; color: var(--rp-text); font: inherit; font-size: 11px; cursor: pointer; transition: box-shadow .2s, color .2s, border-color .2s; }
  .pop .rc.armed { color: var(--rp-warn); border-color: var(--rp-warn); }
  /* Wi-Fi password pop-up: the QR code to scan, on white so phones read it in dark mode too. */
  .pop .qrbox { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 6px 0 2px; }
  .pop .qrbox svg { width: min(210px, 70%); height: auto; border-radius: 10px; }
  .pop .qrbox small { color: var(--rp-muted); font-size: 11px; }
  .pop .rc.done { color: var(--rp-ok, #34b870); border-color: currentColor; }
  /* A small tile that opens a pop-up (the passwords): its arrow sits where a switch would. */
  :host .tile.third > .chev { grid-area: t; margin: 0; justify-self: end; }
  .pop-list { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: auto; display: grid; grid-auto-rows: min-content; gap: 6px; padding: 6px; margin: -6px; }
  /* Only a tab with more lines than fit scrolls, inside the card; a fade shows there's more below. */
  .rows.more { -webkit-mask-image: linear-gradient(#000 calc(100% - 28px), transparent); mask-image: linear-gradient(#000 calc(100% - 28px), transparent); }
  .rows.more.end { -webkit-mask-image: none; mask-image: none; }
  .tile { position: relative; overflow: hidden; display: flex; align-items: center; gap: 10px; min-width: 0; padding: 7px 10px; border: var(--rp-bw) solid var(--rp-line); border-radius: var(--rp-r); }
  .tile.link { cursor: pointer; }
  /* Hover, as on the author's other cards: a shadow with a thin accent ring before the tap, on everything you can tap. */
  .tile, .act, .tabs button, .head .pill { transition: box-shadow .2s ease, background .2s ease, filter .2s ease; }
  .head .pill:hover { box-shadow: var(--card-hover); }
  /* One hover for everything you can tap: the same shadow and thin accent ring as on the author's other cards. */
  .tile.wide { grid-column: span 2; }
  .tile ha-icon { flex: none; color: var(--rp-accent); --mdc-icon-size: 20px; }
  /* Alerts look the same in every card: the whole tile gets a light tint of the alert colour and the value takes that colour. */
  .tile.warn .v { color: var(--rp-warn); }
  .tile.danger .v { color: var(--rp-danger); }
  .tile.tile.warn { background-image: linear-gradient(color-mix(in srgb,var(--rp-warn) 16%,transparent),color-mix(in srgb,var(--rp-warn) 16%,transparent)); }
  .tile.tile.danger { background-image: linear-gradient(color-mix(in srgb,var(--rp-danger) 16%,transparent),color-mix(in srgb,var(--rp-danger) 16%,transparent)); }
  .tile.ok .v { color: var(--rp-ok); }
  .tile div { display: flex; flex-direction: column; min-width: 0; }
  .tile .k { font-size: 12px; line-height: 1.25; color: var(--rp-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .tile .v { font-size: 15px; line-height: 1.3; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .tile .bar { position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: var(--rp-fill); }
  .tile .bar span { display: block; height: 100%; border-radius: 0 3px 3px 0; background: var(--rp-accent); }
  .tile.warn .bar span { background: var(--rp-warn); }
  .tile.danger .bar span { background: var(--rp-danger); }
  /* Network cards: a switch inside a tile, a photo that opens the admin page. */
  .tile .toggle { margin-inline-start: auto; }
  .tile .toggle:disabled { opacity: .5; cursor: default; }
  .tile.off ha-icon { color: var(--rp-muted); }
  .board { cursor: default; }
  .board.link { cursor: pointer; }
  .board img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; filter: drop-shadow(0 8px 18px rgba(0,0,0,.30)); }
  /* Six columns: a tile takes half a row, a switch tile a third (three in a row), a wide tile the whole row. */
  :host .rows { gap: 6px; grid-template-columns: repeat(6, minmax(0, 1fr)); }
  :host .rows > * { grid-column: span 3; }
  :host .rows > .grp, :host .rows > .chips, :host .rows > .wide { grid-column: 1 / -1; }
  :host .rows > .third { grid-column: span 2; }
  /* A third-width tile: icon and name on top, the value and its switch below. */
  :host .tile.third { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; grid-template-areas: "i k k" "v v t"; column-gap: 6px; row-gap: 1px; align-items: center; padding: 6px 8px 7px; }
  :host .tile.third > ha-icon { grid-area: i; --mdc-icon-size: 16px; }
  :host .tile.third > div { display: contents; }
  :host .tile.third .k { grid-area: k; }
  :host .tile.third .v { grid-area: v; }
  :host .tile.third .toggle { grid-area: t; margin: 0; }
  .board:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
  /* A fixed size, set by the Overview section; only a much longer section scrolls inside the card, so the card never jumps. */
  .body { box-sizing: border-box; padding: 12px 18px 14px; display: flex; flex-direction: column; gap: 14px; overflow: hidden; height: var(--netcard-height, 520px); }
  /* Once measured, the list area takes the height the Overview needs (see _size). */
  .body.sized { height: auto; }
  .body.sized .rows { flex: none; box-sizing: border-box; }
  /* Each tile reads title first: its name in bold, the reading under it a little smaller (status colours stay). */
  :host .tile .k { font-size: 13px; font-weight: 600; color: var(--rp-text); }
  :host .tile .v { font-size: 12px; font-weight: 500; color: var(--rp-muted); }
  :host .tile.ok .v { color: var(--rp-ok); }
  :host .tile.warn .v, :host .tile.warn ha-icon { color: var(--rp-warn); }
  :host .tile.danger .v, :host .tile.danger ha-icon { color: var(--rp-danger); }
  :host .act b { font-size: 13px; font-weight: 600; }
  :host .act small { font-size: 12px; }
  /* Omada's teal is too dark to read on a dark theme, so a lighter shade of it is used there. */
  :host([dark]) { --rp-accent: var(--netcard-accent, #3aa8a4); }
`;
/* ---------- Omada AP Card: a TP-Link Omada access point through the TP-Link Omada Open API integration ---------- */
const tk = (key, domain) => (e) => e.platform === 'omada_open_api' && e.translation_key === key && (!domain || e.entity_id.startsWith(`${domain}.`));
const ssid = (n) => (e) => e.platform === 'omada_open_api' && e.translation_key === 'ap_ssid' && e.entity_id.startsWith('switch.') && ssidIndex(e) === n;
let SSID_ORDER = new Map();
const ssidIndex = (e) => SSID_ORDER.get(e.entity_id);
const PROFILE = {
  tag: 'omada-ap-card',
  cardName: 'Omada AP Card',
  description: 'A TP-Link Omada access point: CPU and RAM rings, SSIDs and radios you can switch, clients per band, radio load and restart. Tap the photo for the controller.',
  integration: 'omada_open_api',
  accent: '#0c5c5c',
  logo: 'data:image/webp;base64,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',
  photo: 'data:image/webp;base64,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',
  // Entities matched by the end of their unique id: only this integration's registry entries are read for them.
  uniqueIds: false,
  photoAlt: 'Omada access point',
  notFound: 'No Omada access point found. Add the TP-Link Omada Open API integration, or pick the access point in the card editor.',
  isDevice: (d, hass) => Object.values(hass.entities).some((e) => e.device_id === d.id && e.platform === 'omada_open_api' && e.translation_key === 'radio_2g'),
  extraDevices: (hass, dev) => {
    // The SSID switches, in the order the integration created them (first: the main network).
    const list = Object.values(hass.entities).filter((e) => e.device_id === dev.id && e.platform === 'omada_open_api' && e.translation_key === 'ap_ssid' && !e.disabled_by);
    SSID_ORDER = new Map(list.map((e, i) => [e.entity_id, i]));
    return [];
  },
  keys: {
    cpu: tk('cpu_util'), ram: tk('mem_util'),
    clients: tk('client_num'), wireless: tk('wireless_clients'), guest: tk('guest_clients'),
    c24: tk('clients_2g'), c5: tk('clients_5g'), c52: tk('clients_5g2'), c6: tk('clients_6g'),
    uptime: tk('uptime'), ip: tk('device_ip'), detail: tk('detail_status'), status: tk('status', 'binary_sensor'),
    rx: tk('rx_activity'), tx: tk('tx_activity'), link: tk('link_speed'), uplink: tk('uplink_device'),
    led: tk('ap_led'), radio24: tk('radio_2g'), radio5: tk('radio_5g'), radio52: tk('radio_5g2'), radio6: tk('radio_6g'),
    ssid0: ssid(0), ssid1: ssid(1), ssid2: ssid(2), ssid3: ssid(3), ssid4: ssid(4), ssid5: ssid(5),
    tx24: tk('radio_tx_util_2g'), rx24: tk('radio_rx_util_2g'), int24: tk('radio_inter_util_2g'), busy24: tk('radio_busy_util_2g'),
    tx5: tk('radio_tx_util_5g'), rx5: tk('radio_rx_util_5g'), int5: tk('radio_inter_util_5g'), busy5: tk('radio_busy_util_5g'),
    tx52: tk('radio_tx_util_5g2'), rx52: tk('radio_rx_util_5g2'), int52: tk('radio_inter_util_5g2'), busy52: tk('radio_busy_util_5g2'),
    tx6: tk('radio_tx_util_6g'), rx6: tk('radio_rx_util_6g'), int6: tk('radio_inter_util_6g'), busy6: tk('radio_busy_util_6g'),
    firmware: tk('firmware', 'update'), reboot: tk('reboot', 'button'), locate: tk('locate', 'button'),
  },
  labels: { device_id: 'Access point', url: 'Admin page address (opened from the photo), e.g. https://192.168.0.23:8043', name: 'Name (default: the access point model)', section: 'Section shown first' },
  title: (card, dev) => dev?.name_by_user || (dev?.model ? `Omada ${String(dev.model).replace(/\(.*$/, '').trim()}` : 'Omada Access Point'),
  /** The line under the name, in parts: [text, entity it opens]. */
  sub: (card, dev) => {
    const t = Date.parse(card._s('uptime')?.state ?? '');
    return [dev?.sw_version && [`Firmware ${dev.sw_version.split(' ')[0]}`, card._fwEntity()], Number.isFinite(t) && [`Up ${uptimeText((Date.now() - t) / 1000)}`, card._map?.uptime]].filter(Boolean);
  },
  clientSource: 'ap',
  pillRole: 'status',
  pill: (card) => {
    const s = card._s('status');
    if (!s || !['on', 'off'].includes(s.state)) return undefined;
    return s.state === 'on' ? { text: 'Online', icon: 'mdi:access-point-check' } : { text: 'Offline', icon: 'mdi:access-point-off', bad: true };
  },
  gauges: (card) => {
    // Traffic right now: download under the first ring, upload under the second, one short line each.
    const rx = card._n('rx'), tx = card._n('tx');
    return { cpu: card._n('cpu'), cpuSub: rx !== undefined ? `↓ ${mbsText(rx)}` : '', ram: card._n('ram'), ramSub: tx !== undefined ? `↑ ${mbsText(tx)}` : '' };
  },
  // Same four sections, in the same order, as the router card: Overview · Wi-Fi · Clients · System.
  sections: [
    { id: 'overview', label: 'Overview', icon: 'mdi:view-dashboard-outline', tiles: (c) => {
      const t = Date.parse(c._s('uptime')?.state ?? '');
      return [
        { group: 'Connection' },
        { icon: 'mdi:lan-connect', k: 'Status', v: c._s('detail')?.state ?? '—', role: 'detail', lvl: c._s('status')?.state === 'off' ? 'danger' : c._s('status')?.state === 'on' ? 'ok' : '' },
        { icon: 'mdi:timer-outline', k: 'Connected for', v: Number.isFinite(t) ? uptimeText((Date.now() - t) / 1000) : '—', role: 'uptime' },
        { icon: 'mdi:ip-network-outline', k: 'Address (LAN)', v: c._s('ip')?.state ?? '—', role: 'ip', wide: true },
        { group: 'Traffic' },
        { icon: 'mdi:speedometer', k: 'Speed now', v: `↓ ${mbsText(c._n('rx'))} · ↑ ${mbsText(c._n('tx'))}`, role: 'rx', wide: true },
      ];
    } },
    { id: 'wifi', label: 'Wi-Fi', icon: 'mdi:wifi', tiles: (c) => {
      const name = (role) => String(c._s(role)?.attributes?.friendly_name ?? '').replace(c._dev?.name_by_user || c._dev?.name || '\u0000', '').replace(/^\s*(Wireless|SSID)[:\s]*/i, '').replace(/\s*SSID$/i, '').trim() || 'SSID';
      const sw = (role, icon, k) => c._map[role] && { icon, k, v: c._on(role) ? 'On' : c._s(role)?.state === 'off' ? 'Off' : '—', role, toggle: role };
      const pct = (r) => c._n(r);
      const util = (b, k) => {
        const tx = pct(`tx${b}`), rx = pct(`rx${b}`);
        if (tx === undefined && rx === undefined) return undefined;
        const sum = (tx ?? 0) + (rx ?? 0);
        return { icon: 'mdi:chart-donut', k: `${k} airtime used`, v: `${Math.round(sum)}% · Tx ${Math.round(tx ?? 0)}% · Rx ${Math.round(rx ?? 0)}%`, role: `rx${b}`, bar: sum, lvl: level(sum, 60, 85), wide: true };
      };
      const intf = (b, k) => c._map[`int${b}`] && { icon: 'mdi:sine-wave', k: `${k} interference`, v: `${Math.round(pct(`int${b}`) ?? 0)}%`, role: `int${b}`, bar: pct(`int${b}`), lvl: level(pct(`int${b}`), 30, 60) };
      // Same names as the router card: Wi-Fi, IoT, Guest (in that order); the network's own name shows on hover.
      const nets = [0, 1, 2, 3, 4, 5].filter((i) => c._map[`ssid${i}`]).map((i) => ({ i, n: name(`ssid${i}`) }))
        .map((x) => ({ ...x, kind: /guest/i.test(x.n) ? 'guest' : /iot/i.test(x.n) ? 'iot' : 'main' }))
        .sort((a, b) => ['main', 'iot', 'guest'].indexOf(a.kind) - ['main', 'iot', 'guest'].indexOf(b.kind) || a.i - b.i)
        .map((x, _, all) => {
          const label = { main: 'Wi-Fi', iot: 'IoT', guest: 'Guest' }[x.kind];
          const t = sw(`ssid${x.i}`, { main: 'mdi:wifi', iot: 'mdi:home-automation', guest: 'mdi:account-multiple-outline' }[x.kind], all.filter((y) => y.kind === x.kind).length > 1 ? `${label} · ${x.n}` : label);
          return t && { ...t, title: x.n, third: true };
        });
      // Passwords (Omada integration, "SSID password sensors" on): one tile per SSID, same names as above.
      const pw = wifiPasswords(c, () => true).map((p) => ({ ...p, kind: p.a.guest ? 'guest' : /iot/i.test(p.a.ssid) ? 'iot' : 'main' }))
        .sort((a, b) => ['main', 'iot', 'guest'].indexOf(a.kind) - ['main', 'iot', 'guest'].indexOf(b.kind) || String(a.a.ssid).localeCompare(String(b.a.ssid)));
      const pwt = pw.map((p) => {
        const label = { main: 'Wi-Fi', iot: 'IoT', guest: 'Guest' }[p.kind];
        return passwordTile(`${p.kind}_${p.id}`, 'mdi:wifi-lock', pw.filter((x) => x.kind === p.kind).length > 1 ? `${label} · ${p.a.ssid}` : label, [p]);
      });
      return [
        { group: 'Networks' }, ...nets,
        pwt.length && { group: 'Passwords' }, ...pwt,
        { group: 'Radios' },
        // Tri-band and Wi-Fi 6E / 7 access points also have a second 5 GHz and a 6 GHz radio; each shows when the AP has it.
        sw('radio24', 'mdi:radio-tower', '2.4 GHz radio'), sw('radio5', 'mdi:radio-tower', '5 GHz radio'),
        sw('radio52', 'mdi:radio-tower', '5 GHz (2) radio'), sw('radio6', 'mdi:radio-tower', '6 GHz radio'),
        util('24', '2.4 GHz'), util('5', '5 GHz'), util('52', '5 GHz (2)'), util('6', '6 GHz'),
        intf('24', '2.4 GHz'), intf('5', '5 GHz'), intf('52', '5 GHz (2)'), intf('6', '6 GHz'),
      ];
    } },
    { id: 'clients', label: 'Clients', icon: 'mdi:devices', tiles: (c) => {
      const v = (r) => { const n = c._n(r); return n === undefined ? '—' : String(Math.round(n)); };
      // A band shows when it has clients, or when the AP has that radio (2.4 and 5 GHz always).
      const radioOf = { c52: 'radio52', c6: 'radio6' };
      const band = (role, k) => c._map[role] && (c._n(role) > 0 || role === 'c24' || role === 'c5' || !!c._map[radioOf[role]]) && { icon: 'mdi:wifi', k, v: v(role), role };
      const bands = [band('c24', '2.4 GHz'), band('c5', '5 GHz'), band('c52', '5 GHz (2)'), band('c6', '6 GHz')].filter(Boolean);
      return [
        // Tap for who is connected, by network.
        (() => { const cl = c._clientList(); return { icon: 'mdi:devices', k: 'All clients', v: v('clients'), role: 'clients', wide: true, pop: cl.count ? { id: 'clients', title: 'Connected devices', sub: `${cl.count} listed`, rows: cl.rows } : undefined }; })(),
        { group: 'By network' },
        // Each network: how many are on it, and tap for who (from the clients Omada tracks; the counts sensors otherwise).
        ...(() => {
          const listed = c._clientList().count > 0;
          return [['main', 'mdi:wifi', 'Wi-Fi', 'wireless'], ['iot', 'mdi:home-automation', 'IoT', undefined], ['guest', 'mdi:account-multiple-outline', 'Guests', 'guest']].map(([kind, icon, k, role]) => {
            if (!listed) return role && { icon, k, v: v(role), role };
            const cl = c._clientList(kind);
            return { icon, k, v: String(cl.count), role: role ?? 'clients', pop: cl.count ? { id: 'clients', title: `${k} devices`, sub: `${cl.count} connected`, rows: cl.rows } : undefined };
          });
        })(),
        bands.length && { group: 'By band' }, ...bands,
      ];
    } },
    { id: 'system', label: 'System', icon: 'mdi:cog-outline', tiles: (c) => {
      const fw = c._s('firmware');
      const fwText = !fw ? (c._dev?.sw_version ?? '—').split(' ')[0] : fw.state === 'on' ? `${fw.attributes.installed_version ?? ''} → ${fw.attributes.latest_version ?? ''}` : `${(fw.attributes.installed_version ?? c._dev?.sw_version ?? '').split(' ')[0]} · Up to date`;
      const sw = (role, icon, k) => c._map[role] && { icon, k, v: c._on(role) ? 'On' : 'Off', role, toggle: role };
      return [
        c._map.led && { group: 'Services' },
        sw('led', 'mdi:led-outline', 'Status light'),
        { group: 'Actions' },
        c._map.locate && { icon: 'mdi:map-marker-radius-outline', act: { role: 'locate', label: 'Locate', sub: 'Blinks the light so you can find it', doneText: 'Blinking' } },
        { icon: 'mdi:restart', act: { role: 'reboot', label: 'Restart', sub: 'Wi-Fi from this access point drops for a minute', confirm: true, doneText: 'Restarting…' } },
        // The version comes last, as on the router and the Raspberry Pi.
        { group: 'Software' },
        // The firmware opens its update entity; next to it, check for new firmware (or install it, tapped twice).
        { icon: fw?.state === 'on' ? 'mdi:package-up' : 'mdi:package-variant-closed-check', k: 'Firmware', v: fwText, role: 'firmware', lvl: fw?.state === 'on' ? 'warn' : '', wide: !fw },
        fw && { icon: fw.state === 'on' ? 'mdi:download' : 'mdi:refresh', act: { role: 'firmware', label: fw.state === 'on' ? 'Install update' : 'Check for updates', sub: fw.state === 'on' ? 'The access point restarts while it updates' : 'Asks the controller for new firmware', confirm: fw.state === 'on', doneText: fw.state === 'on' ? 'Installing…' : 'Checked' } },
      ];
    } },
  ],
};

/* ---------- Shared by the network device cards (built from src/base.js) ---------- */
/** Each network card's height on this page, so the router and the access point cards line up. */
const NET_SIZES = (window.__netcardSizes ??= new Map());
const esc = (text) => String(text ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/* ---------- Wi-Fi QR code (byte mode, error correction M, versions 1–10; no library) ----------
   Follows ISO/IEC 18004: Reed–Solomon over GF(256) (poly 0x11D), the eight masks scored by the four penalty rules. */
const qrMatrix = (text) => {
  const data = [...new TextEncoder().encode(text)];
  // [error-correction codewords per block, blocks of the first group, data per block, blocks of the second group (data + 1)]
  const M = [null, [10, 1, 16, 0], [16, 1, 28, 0], [26, 1, 44, 0], [18, 2, 32, 0], [24, 2, 43, 0], [16, 4, 27, 0], [18, 4, 31, 0], [22, 2, 38, 2], [22, 3, 36, 2], [26, 4, 43, 1]];
  const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  let ver = 1;
  for (; ver <= 10; ver++) {
    const [, b1, d1, b2] = M[ver];
    if (4 + (ver < 10 ? 8 : 16) + 8 * data.length <= 8 * (b1 * d1 + b2 * (d1 + 1))) break;
  }
  if (ver > 10) return null;
  const [ecLen, b1, d1, b2] = M[ver], capacity = b1 * d1 + b2 * (d1 + 1);
  // Bit stream: mode 0100, length, bytes, terminator, padding.
  const bits = [];
  const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
  put(4, 4); put(data.length, ver < 10 ? 8 : 16); data.forEach((b) => put(b, 8));
  put(0, Math.min(4, capacity * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const words = [];
  for (let i = 0; i < bits.length; i += 8) words.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
  for (let p = 0; words.length < capacity; p++) words.push(p % 2 ? 0x11 : 0xEC);
  // Reed–Solomon.
  const EXP = new Array(512), LOG = new Array(256);
  for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = (x << 1) ^ (x & 0x80 ? 0x11D : 0); }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
  let gen = [1];
  for (let i = 0; i < ecLen; i++) { const g = new Array(gen.length + 1).fill(0); gen.forEach((c, j) => { g[j] ^= c; g[j + 1] ^= mul(c, EXP[i]); }); gen = g; }
  const ecc = (block) => {
    const r = new Array(ecLen).fill(0);
    block.forEach((b) => { const f = b ^ r.shift(); r.push(0); for (let j = 0; j < ecLen; j++) r[j] ^= mul(gen[j + 1], f); });
    return r;
  };
  const blocks = [];
  for (let i = 0, at = 0; i < b1 + b2; i++) { const n = d1 + (i < b1 ? 0 : 1); blocks.push(words.slice(at, at + n)); at += n; }
  const ecs = blocks.map(ecc), out = [];
  for (let i = 0; i <= d1; i++) blocks.forEach((b) => i < b.length && out.push(b[i]));
  for (let i = 0; i < ecLen; i++) ecs.forEach((e) => out.push(e[i]));
  // Function patterns.
  const size = ver * 4 + 17, m = [], fn = [];
  for (let i = 0; i < size; i++) { m.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
  const set = (x, y, v) => { m[y][x] = v; fn[y][x] = true; };
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  const finder = (cx, cy) => {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy));
      if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4);
    }
  };
  finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
  const al = ALIGN[ver];
  al.forEach((ay, i) => al.forEach((ax, j) => {
    if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) return;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }));
  const format = (mask) => {
    const d = (0 << 3) | mask; // level M = 00
    let r = d;
    for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const b = ((d << 10) | r) ^ 0x5412;
    const bit = (i) => ((b >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true);
  };
  format(0);
  if (ver >= 7) {
    let r = ver;
    for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25);
    const b = (ver << 12) | r;
    for (let i = 0; i < 18; i++) { const v = ((b >>> i) & 1) === 1, a = size - 11 + (i % 3), c = Math.floor(i / 3); set(a, c, v); set(c, a, v); }
  }
  // Data, in the zigzag order.
  let k = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) {
      const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
      if (!fn[y][x] && k < out.length * 8) { m[y][x] = ((out[k >>> 3] >>> (7 - (k & 7))) & 1) === 1; k++; }
    }
  }
  const MASKS = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0];
  const apply = (mask) => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && MASKS[mask](x, y)) m[y][x] = !m[y][x]; };
  const penalty = () => {
    let p = 0, dark = 0;
    const runs = (get) => {
      for (let a = 0; a < size; a++) {
        let run = 1;
        for (let b = 1; b <= size; b++) {
          if (b < size && get(a, b) === get(a, b - 1)) run++;
          else { if (run >= 5) p += run - 2; run = 1; }
        }
        for (let b = 0; b + 10 < size + 4; b++) {
          const at = (i) => (b + i - 4 >= 0 && b + i - 4 < size ? get(a, b + i - 4) : false);
          const pat = [1, 0, 1, 1, 1, 0, 1].map(Boolean);
          const core = pat.every((v, i) => at(i + 4) === v);
          if (core && ([0, 1, 2, 3].every((i) => !at(i)) || [11, 12, 13, 14].every((i) => !at(i)))) p += 40;
        }
      }
    };
    runs((a, b) => m[a][b]); runs((a, b) => m[b][a]);
    for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) { const c = m[y][x]; if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) p += 3; }
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (m[y][x]) dark++;
    return p + Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
  };
  let best = 0, bestScore = Infinity;
  for (let mask = 0; mask < 8; mask++) { apply(mask); format(mask); const s = penalty(); if (s < bestScore) { bestScore = s; best = mask; } apply(mask); }
  apply(best); format(best);
  return m;
};

/** The QR code as an SVG (dark modules on white, with the quiet zone), sized by its container. */
const qrSvg = (text) => {
  const m = qrMatrix(text);
  if (!m) return '';
  const n = m.length + 8;
  let d = '';
  m.forEach((row, y) => row.forEach((on, x) => { if (on) d += `M${x + 4} ${y + 4}h1v1h-1z`; }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="Wi-Fi QR code"><rect width="${n}" height="${n}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
};

/** Wi-Fi password sensors of the integration (TP-Link Router with "Read Wi-Fi network names and passwords" on, Omada with "SSID password sensors" on): the ones
 *  whose state carries the network name, password and QR payload. `keep` picks the ones that belong to this card. */
const wifiPasswords = (card, keep) => Object.values(card._hass?.entities ?? {})
  .filter((e) => e.platform === PROFILE.integration && !e.disabled_by && keep(e))
  .map((e) => ({ id: e.entity_id, a: card._hass.states[e.entity_id]?.attributes ?? {} }))
  .filter((p) => p.a.wifi_qr !== undefined && p.a.ssid);
/** A password tile: the password hidden; a tap opens it with the QR code to scan and a Copy button. */
const passwordTile = (key, icon, k, nets) => {
  const n = nets[0], pw = n.a.password;
  const rows = nets.length > 1 && nets.some((x) => x.a.ssid !== n.a.ssid || x.a.password !== pw)
    ? nets.flatMap((x) => [{ group: x.band }, ...passwordRows(x)])
    : passwordRows(n);
  return { icon, k, v: pw ? '••••••••' : 'Open', title: n.a.ssid, third: true, pop: { id: `pw_${key}`, title: `${k} password`, sub: n.a.ssid, rows } };
};
const passwordRows = (n) => [
  { icon: 'mdi:wifi', k: 'Network', v: n.a.ssid, entity: n.id },
  { icon: 'mdi:key-variant', k: 'Password', v: n.a.password || 'None (open network)', copy: n.a.password || undefined },
  { qr: n.a.wifi_qr, label: `Scan to join ${n.a.ssid}` },
];

/** Puts html into a container but replaces only the children that changed (and keeps the scroll position),
 *  so a list that is being scrolled doesn't jump back or stop when a value in it updates. */
function patchChildren(el, html) {
  if (el.dataset.html === html) return;
  const top = el.scrollTop;
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  const next = [...tmp.children], prev = [...el.children];
  next.forEach((n, i) => { const o = prev[i]; if (!o) el.appendChild(n); else if (o.outerHTML !== n.outerHTML) o.replaceWith(n); });
  prev.slice(next.length).forEach((o) => o.remove());
  el.dataset.html = html;
  if (el.scrollTop !== top) el.scrollTop = top;
}
const num = (state) => { const n = Number(state?.state); return state && Number.isFinite(n) ? n : undefined; };
const round = (n, d = 1) => (n === undefined ? undefined : Number(n.toFixed(d)));
/** Seconds → "4d 3h" / "3h 12m" / "12m". */
const uptimeText = (seconds) => {
  if (!Number.isFinite(seconds) || seconds < 0) return '—';
  const d = Math.floor(seconds / 86400), h = Math.floor((seconds % 86400) / 3600), m = Math.floor((seconds % 3600) / 60);
  if (d) return `${d}d ${h}h`;
  if (h) return `${h}h ${m}m`;
  return `${m}m`;
};
/** Bytes → "812 MB" / "6.3 GB" / "1.2 TB". */
/** Mbit/s → "850 kbit/s" / "6.6 Mbit/s". */
/** MB/s → "28 kB/s" / "1.2 MB/s". */
const mbsText = (v) => (v === undefined ? '—' : v < 1 ? `${Math.round(v * 1000)} kB/s` : `${round(v, 1)} MB/s`);
/** Link speed in Mbit/s → "1 Gbps" / "100 Mbps". */
const level = (value, warn, danger) => (value === undefined ? '' : value >= danger ? 'danger' : value >= warn ? 'warn' : '');

const R = 40, CIRC = 2 * Math.PI * R, ARC = CIRC * 0.75;
const gaugeSvg = () => `<svg viewBox="0 0 100 92"><circle class="track" cx="50" cy="50" r="${R}" stroke-dasharray="${ARC} ${CIRC}" transform="rotate(135 50 50)"/><circle class="arc" cx="50" cy="50" r="${R}" stroke-dasharray="${ARC} ${CIRC}" stroke-dashoffset="${ARC}" transform="rotate(135 50 50)"/><text class="val" x="50" y="48">—</text><text class="unit" x="50" y="66">%</text></svg>`;

/** The device of this card: the one picked in the editor, or the first one the profile recognises. */
const findDevice = (hass, profile, deviceId) => {
  const devices = Object.values(hass.devices ?? {});
  if (deviceId && hass.devices?.[deviceId]) return hass.devices[deviceId];
  return devices.find((d) => profile.isDevice(d, hass));
};
/** Unique ids are not in the frontend's entity list. Only this integration's entries are read (a few hundred, not the
 *  whole registry of every entity in the house), once, and shared by all cards; profiles that don't need them skip it. */
let REG_IDS = PROFILE.uniqueIds ? undefined : new Map();
let REG_LOAD;
const loadRegistry = (hass) => (REG_LOAD ??= (async () => {
  const ids = Object.values(hass.entities ?? {}).filter((e) => e.platform === PROFILE.integration).map((e) => e.entity_id);
  try {
    const got = ids.length ? await hass.callWS({ type: 'config/entity_registry/get_entries', entity_ids: ids }) : {};
    REG_IDS = new Map(Object.entries(got ?? {}).filter(([, r]) => r).map(([id, r]) => [id, r.unique_id]));
  } catch (e) { REG_IDS = new Map(); }
})());
/** The device and entities found last time, kept in this browser so the card draws them at once on the next load. */
const mapCacheKey = (config) => `${PROFILE.tag}:map:${config.device_id ?? 'auto'}`;
/** Entities of a device, by the key the integration gives them (translation key, or the end of the unique id). */
const entityMap = (hass, deviceIds, keys) => {
  const out = {};
  const list = Object.values(hass.entities ?? {}).filter((e) => deviceIds.includes(e.device_id) && !e.disabled_by);
  for (const [role, test] of Object.entries(keys)) {
    const hit = list.find((e) => test(e));
    if (hit) out[role] = hit.entity_id;
  }
  return out;
};

/** A card for one network device: header with logo, device photo (tap: its admin page), CPU and RAM rings,
 *  sections of tiles (tap: the entity), switches you can flip in place, and buttons that need two taps. */
class NetCard extends HTMLElement {
  static get profile() { return PROFILE; }
  static getConfigElement() { return document.createElement(`${PROFILE.tag}-editor`); }
  static getStubConfig() { return {}; }

  setConfig(config) {
    this._config = { ...config };
    this._section = this._section ?? config.section ?? PROFILE.sections[0].id;
    this._built = false;
    this._map = undefined;
  }

  set hass(hass) {
    this._hass = hass;
    // Dark themes get a lighter accent where the brand colour is too dark to read (see :host([dark]) in the style).
    if (this.hasAttribute('dark') !== !!hass.themes?.darkMode) this.toggleAttribute('dark', !!hass.themes?.darkMode);
    if (!this._config) return;
    if (!REG_IDS && hass.entities && Object.keys(hass.entities).length) {
      if (!this._regWait) { this._regWait = true; loadRegistry(hass).then(() => { this._map = undefined; if (this._hass) this.hass = this._hass; }); }
      // Meanwhile, what was found last time (only if that device and its entities still exist), so there is no wait.
      if (!this._map && !this._cacheTried && hass.devices) {
        this._cacheTried = true;
        try {
          const cached = JSON.parse(localStorage.getItem(mapCacheKey(this._config)) || 'null');
          if (cached && hass.devices[cached.dev] && Object.values(cached.map).every((id) => hass.states[id])) {
            this._dev = hass.devices[cached.dev];
            this._map = { ...cached.map, ...(this._config.entities ?? {}) };
          }
        } catch (e) { /* nothing kept */ }
      }
    }
    if (!this._map && REG_IDS && hass.entities && hass.devices) {
      const dev = findDevice(hass, PROFILE, this._config.device_id);
      this._dev = dev;
      const ids = dev ? [dev.id, ...PROFILE.extraDevices(hass, dev)] : [];
      const found = entityMap(hass, ids, PROFILE.keys);
      this._map = { ...found, ...(this._config.entities ?? {}) };
      try { if (dev) localStorage.setItem(mapCacheKey(this._config), JSON.stringify({ dev: dev.id, map: found })); } catch (e) { /* private mode */ }
    }
    if (!this._built) this._build();
    // Home Assistant hands every card a new hass on each change anywhere in the house; draw again only when one of
    // this device's entities changed, or a connected client while the Clients tab (its client list) is showing.
    // The list of what to watch is refreshed every minute and when the tab changes.
    const now = Date.now();
    if (this._map && (!this._watch || now - this._watchAt > 60000 || this._watchSection !== this._section)) {
      const clients = this._section === 'clients' ? Object.keys(hass.states).filter((id) => id.startsWith('device_tracker.')) : [];
      this._watch = [...new Set([...Object.values(this._map), ...clients])];
      this._watchAt = now; this._watchSection = this._section;
    }
    const prev = this._prevStates;
    this._prevStates = hass.states;
    // A new set of entities (the registry finished loading, or the config changed) always draws, even with no state change.
    const fresh = this._drawnMap !== this._map;
    this._drawnMap = this._map;
    if (!fresh && prev && this._watch && this._watch.every((id) => prev[id] === hass.states[id])) return;
    this._render();
  }

  getCardSize() { return 8; }
  getGridOptions() { return { columns: 'full', rows: 'auto', min_columns: 6 }; }
  connectedCallback() {
    this._tick = setInterval(() => this._hass && !document.hidden && this._render(), 30000);
    this._onSize ??= () => this._applySize();
    window.addEventListener('netcard-size', this._onSize);
    // A new card width lays the sections out again.
    this._ro ??= new ResizeObserver(() => { if (this._root?.querySelector('.rows')?.clientWidth && this._hass) this._size(); });
    this._ro.observe(this);
  }
  disconnectedCallback() {
    clearInterval(this._tick);
    window.removeEventListener('netcard-size', this._onSize);
    this._ro?.disconnect();
    NET_SIZES.delete(this);
    window.dispatchEvent(new Event('netcard-size'));
  }

  _s(role) { const id = this._map?.[role]; return id ? this._hass.states[id] : undefined; }
  _n(role) { return num(this._s(role)); }
  _on(role) { return this._s(role)?.state === 'on'; }
  /** The device's firmware update entity, if it has one. */
  _fwEntity() {
    if (this._map?.firmware) return this._map.firmware;
    const id = this._dev?.id;
    return id ? Object.values(this._hass?.entities ?? {}).find((e) => e.device_id === id && e.entity_id.startsWith('update.'))?.entity_id : undefined;
  }
  _more(entityId) { if (entityId) this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId }, bubbles: true, composed: true })); }

  _build() {
    this._built = true;
    const root = this.shadowRoot ?? this.attachShadow({ mode: 'open' });
    this._root = root;
    const secs = PROFILE.sections;
    if (!secs.some((x) => x.id === this._section)) this._section = secs[0].id;
    root.innerHTML = `<style>${STYLE}</style>
      <ha-card>
        <div class="head">
          <div class="badge logo"><img alt="" src="${PROFILE.logo}"></div>
          <div class="ttl"><b class="title"></b><small class="sub"></small></div>
          <span class="pill" hidden><ha-icon></ha-icon><span></span></span>
        </div>
        <div class="body">
          <div class="hero">
            <div class="board" role="link" tabindex="0"><img alt="${esc(PROFILE.photoAlt)}" src="${PROFILE.photo}"></div>
            <div class="gauges">
              <div class="gauge" data-g="cpu">${gaugeSvg()}<span class="lbl">CPU</span><span class="sub"></span></div>
              <div class="gauge" data-g="ram">${gaugeSvg()}<span class="lbl">${PROFILE.ramLabel ?? 'RAM'}</span><span class="sub"></span></div>
            </div>
          </div>
          <div class="tabs" style="--n:${secs.length}">${secs.map((s) => `<button type="button" data-s="${s.id}"><ha-icon icon="${s.icon}"></ha-icon><span class="lbl">${s.label}</span></button>`).join('')}</div>
          <div class="rows"></div>
        </div>
        <div class="pop" hidden></div>
      </ha-card>`;
    // The photo opens the device's admin page (the address set in the card editor).
    const board = root.querySelector('.board');
    const open = () => { const url = this._url(); if (url) window.open(url, '_blank', 'noopener'); };
    board.addEventListener('click', open);
    board.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(); } });
    root.querySelector('.tabs').addEventListener('click', (ev) => {
      const id = ev.target.closest('button')?.dataset.s;
      if (id) { this._section = id; this._pop = null; this._render(); }
    });
    const rows = root.querySelector('.rows');
    rows.addEventListener('scroll', () => rows.classList.toggle('end', rows.scrollTop + rows.clientHeight >= rows.scrollHeight - 4), { passive: true });
    rows.addEventListener('click', (ev) => {
      const pop = ev.target.closest('[data-pop]');
      if (pop) { this._pop = pop.dataset.pop; return this._renderPop(); }
      const tg = ev.target.closest('[data-toggle]');
      if (tg) return this._toggle(tg.dataset.toggle);
      const act = ev.target.closest('.act');
      if (act && !act.disabled) return this._press(act.dataset.role, act.dataset.confirm === '1');
      const path = ev.target.closest('.tile')?.dataset.path;
      if (path) { history.pushState(null, '', path); window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } })); return; }
      this._more(ev.target.closest('.tile')?.dataset.entity);
    });
    // While a pop-up is open, a tap anywhere else on the card closes it (and does nothing else), like the other cards.
    root.addEventListener('click', (ev) => {
      if (!this._pop) return;
      const box = root.querySelector('.pop');
      if (box && !box.hidden && !ev.composedPath().includes(box)) { ev.stopPropagation(); ev.preventDefault(); this._pop = null; this._renderPop(); }
    }, true);
    root.querySelector('.pop').addEventListener('click', (ev) => {
      if (ev.target.closest('[data-back]')) { this._pop = null; return this._renderPop(); }
      // Copy: the password to the clipboard (the textarea way where the clipboard API is missing).
      const copy = ev.target.closest('[data-copy]')?.dataset.copy;
      if (copy !== undefined) {
        const done = () => { this._copied = copy; this._copiedAt = Date.now(); this._renderPop(); setTimeout(() => this._renderPop(), 2100); };
        const legacy = () => { const t = document.createElement('textarea'); t.value = copy; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } finally { t.remove(); } };
        if (navigator.clipboard?.writeText) navigator.clipboard.writeText(copy).then(done, legacy); else legacy();
        return;
      }
      // Reconnect: the first tap asks, the second sends it.
      const rc = ev.target.closest('[data-rc]')?.dataset.rc;
      if (rc) {
        if (this._rcArmed === rc) {
          this._rcArmed = null; clearTimeout(this._rcTimer);
          this._rcSent = { id: rc, at: Date.now() };
          this._hass.callService('button', 'press', { entity_id: rc }).catch((e) => { this._msg = `${rc}: ${e?.message ?? e}`; this._render(); });
          setTimeout(() => this._renderPop(), 8100);
        } else {
          this._rcArmed = rc; clearTimeout(this._rcTimer);
          this._rcTimer = setTimeout(() => { this._rcArmed = null; this._renderPop(); }, 4000);
        }
        return this._renderPop();
      }
      this._more(ev.target.closest('.tile')?.dataset.entity);
    });
    root.querySelector('[data-g="cpu"]').addEventListener('click', () => this._more(this._map?.cpu));
    root.querySelector('[data-g="ram"]').addEventListener('click', () => this._more(this._map?.ram));
    root.querySelector('.pill').addEventListener('click', () => this._more(this._map?.[PROFILE.pillRole]));
    const sub = root.querySelector('.sub');
    const openPart = (el) => {
      if (el?.dataset.more) return this._more(el.dataset.more);
      if (el?.dataset.path) { history.pushState(null, '', el.dataset.path); window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } })); }
    };
    sub.addEventListener('click', (ev) => openPart(ev.target.closest('[data-more], [data-path]')));
    sub.addEventListener('keydown', (ev) => { const el = ev.target.closest?.('[data-more], [data-path]'); if (el && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); openPart(el); } });
  }

  _url() {
    const u = String(this._config.url ?? '').trim();
    if (!u) return '';
    return /^[a-z][a-z0-9+.-]*:\/\//i.test(u) ? u : `http://${u}`;
  }

  /** Flip a switch in place; the tile shows the new state as soon as Home Assistant confirms it. */
  async _toggle(role) {
    const id = this._map?.[role];
    if (!id || this._busy?.[role]) return;
    this._busy = { ...(this._busy ?? {}), [role]: true }; this._render();
    try { await this._hass.callService('homeassistant', 'toggle', { entity_id: id }); } catch (e) { this._msg = `${this._s(role)?.attributes?.friendly_name ?? id}: ${e?.message ?? e}`; }
    delete this._busy[role]; this._render();
  }

  /** Buttons: the first tap arms (when it needs confirming), a second tap within 4 s presses it. */
  async _press(role, confirm) {
    const id = this._map?.[role];
    if (!id) return;
    if (confirm && this._armed !== role) { this._armed = role; clearTimeout(this._armTimer); this._armTimer = setTimeout(() => { this._armed = undefined; this._render(); }, 4000); return this._render(); }
    this._armed = undefined; this._pressing = role; this._render();
    // An update entity: install when an update is waiting, otherwise ask for a fresh check.
    const upd = id.startsWith('update.'), waiting = upd && this._hass.states[id]?.state === 'on';
    try {
      if (!upd) await this._hass.callService('button', 'press', { entity_id: id });
      else if (waiting) await this._hass.callService('update', 'install', { entity_id: id });
      else await this._hass.callService('homeassistant', 'update_entity', { entity_id: id });
      this._done = { role, at: Date.now() };
    } catch (e) { this._msg = `${e?.message ?? e}`; }
    this._pressing = undefined; this._render();
  }

  _gauge(key, value, sub, warn, danger) {
    const el = this._root.querySelector(`[data-g="${key}"]`);
    const v = value === undefined ? undefined : Math.max(0, Math.min(100, value));
    el.querySelector('.arc').setAttribute('stroke-dashoffset', String(v === undefined ? ARC : ARC * (1 - v / 100)));
    el.querySelector('.val').textContent = v === undefined ? '—' : String(Math.round(value));
    // Words of a value stay together ("4.4 GB"); a too-long line breaks only after a / or · separator.
    el.querySelector('.sub').textContent = String(sub ?? '').replace(/ /g, '\u00a0').replace(/\u00a0([/·])\u00a0/g, '\u00a0$1 ');
    el.className = `gauge ${value === undefined ? '' : level(value, warn, danger) || 'ok'}`;
  }

  /** One tile. t: {icon, k, v, role (opens it), lvl, bar, wide, toggle (role of a switch), act: {role, label, sub, confirm}}. */
  _tile(t) {
    if (t.group) return `<div class="grp">${esc(t.group)}</div>`;
    // A row of small tiles (the router's ports); each one opens its entity.
    if (t.chips) return `<div class="chips" style="--c:${t.chips.length}">${t.chips.map((c) => {
      const ent = c.role ? this._map?.[c.role] : undefined;
      return `<div class="tile chip ${c.lvl || ''} ${ent ? 'link' : ''}" ${ent ? `data-entity="${esc(ent)}"` : ''}><span class="k">${esc(c.k)}</span><span class="v">${esc(c.v)}</span></div>`;
    }).join('')}</div>`;
    if (t.act) {
      const a = t.act, armed = this._armed === a.role, running = this._pressing === a.role, done = this._done?.role === a.role && Date.now() - this._done.at < 8000;
      const sub = running ? 'Sending…' : armed ? 'Tap again to confirm' : done ? (a.doneText ?? 'Done') : a.sub;
      return `<button type="button" class="act ${t.wide ? 'wide' : ''} ${armed ? 'armed' : ''} ${running ? 'running' : ''}" data-role="${a.role}" data-confirm="${a.confirm ? 1 : 0}" ${!this._map?.[a.role] || this._s(a.role)?.state === 'unavailable' || running ? 'disabled' : ''}><ha-icon icon="${t.icon}"></ha-icon><span><b>${esc(a.label)}</b><small>${esc(sub ?? '')}</small></span></button>`;
    }
    const st = t.toggle ? this._s(t.toggle) : undefined;
    const tg = t.toggle && st ? `<button type="button" class="toggle" data-toggle="${t.toggle}" aria-pressed="${st.state === 'on'}" aria-label="${esc(t.aria ?? t.k)}" ${st.state === 'unavailable' || this._busy?.[t.toggle] ? 'disabled' : ''}></button>` : '';
    const ent = t.entity ?? (t.role ? this._map?.[t.role] : undefined);
    return `<div class="tile ${t.lvl || ''} ${ent || t.pop || t.path ? 'link' : ''} ${t.wide ? 'wide' : ''} ${t.third ? 'third' : ''} ${t.toggle && st?.state !== 'on' ? 'off' : ''}" ${ent ? `data-entity="${esc(ent)}"` : t.path ? `data-path="${esc(t.path)}"` : ''} ${t.pop ? `data-pop="${esc(t.pop.id)}"` : ''} ${t.title ? `title="${esc(t.title)}"` : ''}>
        <ha-icon icon="${t.icon}"></ha-icon>
        <div><span class="k">${esc(t.k)}</span><span class="v">${esc(t.v ?? '—')}</span>${t.bar !== undefined ? `<span class="bar"><span style="width:${Math.max(0, Math.min(100, t.bar))}%"></span></span>` : ''}</div>${tg}${t.pop ? '<ha-icon class="chev" icon="mdi:chevron-right"></ha-icon>' : ''}
      </div>`;
  }

  /** A section's tiles, in order. */
  _tiles(id) {
    const tiles = PROFILE.sections.find((s) => s.id === id).tiles(this).filter(Boolean);
    // Third-width tiles go three to a row; a run that doesn't divide by three ends with halves (or one whole row), so no row has a gap.
    for (let i = 0; i < tiles.length;) {
      if (!tiles[i].third) { i++; continue; }
      let j = i; while (j < tiles.length && tiles[j].third) j++;
      const n = j - i;
      if (n % 3 === 2) { tiles[j - 1] = { ...tiles[j - 1], third: false }; tiles[j - 2] = { ...tiles[j - 2], third: false }; }
      else if (n % 3 === 1) tiles[j - 1] = { ...tiles[j - 1], third: false, wide: true };
      i = j;
    }
    return tiles;
  }

  /**
   * The card's height comes from the Overview: every section is laid out once, out of sight, at the card's width.
   * A section a little taller than the Overview makes the card that much taller (no scrolling for a few pixels);
   * only a section much longer than the Overview scrolls. The router and access point cards on one page share
   * the tallest of their sizes, so they line up.
   */
  _size() {
    const rows = this._root?.querySelector('.rows');
    if (!rows || !this._dev || !rows.clientWidth) return;
    const counts = PROFILE.sections.map((s) => this._tiles(s.id).length).join(',');
    const key = `${rows.clientWidth}|${counts}`;
    if (key !== this._sizeKey) {
      this._sizeKey = key;
      const probe = document.createElement('div');
      probe.className = 'rows probe';
      probe.style.cssText = `position:absolute;visibility:hidden;pointer-events:none;box-sizing:border-box;width:${rows.clientWidth}px;height:auto;max-height:none;overflow:visible`;
      rows.parentElement.appendChild(probe);
      const need = (id) => { probe.innerHTML = this._tiles(id).map((t) => this._tile(t)).join(''); return Math.ceil(probe.getBoundingClientRect().height); };
      const overview = need(PROFILE.sections[0].id);
      const all = PROFILE.sections.map((s) => need(s.id));
      probe.remove();
      this._need = Math.max(overview, ...all.filter((h) => h <= overview + 16));
      NET_SIZES.set(this, this._need);
      window.dispatchEvent(new Event('netcard-size'));
    }
    this._applySize();
  }
  _applySize() {
    const rows = this._root?.querySelector('.rows');
    if (!rows || !this._need) return;
    const h = Math.max(...[...NET_SIZES].filter(([c]) => c.isConnected).map(([, v]) => v), this._need);
    rows.style.height = `${h}px`;
    this._root.querySelector('.body').classList.add('sized');
    // Running over only into the bottom padding (the room left for the hover glow) is not a reason to scroll.
    rows.style.overflowY = rows.scrollHeight - rows.clientHeight > 12 ? 'auto' : 'hidden';
    rows.classList.toggle('more', rows.scrollHeight - rows.clientHeight > 12);
    rows.classList.toggle('end', rows.scrollTop + rows.clientHeight >= rows.scrollHeight - 4);
  }

  /**
   * Who is connected, for the "All clients" pop-up, grouped by network (Wi-Fi, IoT, Guest, through the access point, wired).
   * The router lists the clients its integration tracks; a client it sees on the cable from the access point is shown
   * with the access point's network, found by its address. The access point lists the clients Omada tracks.
   */
  _clientList(only) {
    const states = this._hass?.states ?? {};
    const all = Object.values(states).filter((s) => s.entity_id.startsWith('device_tracker.') && s.state === 'home');
    const kindOf = (net) => /guest/i.test(net ?? '') ? 'guest' : /iot/i.test(net ?? '') ? 'iot' : /wired/i.test(net ?? '') ? 'wired' : 'main';
    const label = { main: 'Wi-Fi', iot: 'IoT', guest: 'Guest', ap: 'Through the access point', wired: 'Wired' };
    const icon = { main: 'mdi:wifi', iot: 'mdi:home-automation', guest: 'mdi:account-multiple-outline', ap: 'mdi:access-point', wired: 'mdi:ethernet' };
    const band = (b) => !b || b === 'None' ? '' : String(b).replace(/^2G$/, '2.4 GHz').replace(/^5G$/, '5 GHz').replace(/^6G$/, '6 GHz');
    const name = (s) => String(s.attributes.friendly_name ?? s.entity_id).replace(/\s*wi-?fi$/i, '');
    const omada = all.filter((s) => s.attributes.connected_ap !== undefined);
    // A client on the access point can be told to reconnect (Omada's Reconnect button for that client).
    const entities = this._hass?.entities ?? {};
    const reconnectOf = (tracker) => { const dev = entities[tracker]?.device_id; return dev ? Object.values(entities).find((e) => e.device_id === dev && e.entity_id.startsWith('button.') && e.entity_id.endsWith('_reconnect'))?.entity_id : undefined; };
    let list;
    if (PROFILE.clientSource === 'router') {
      const viaAp = new Map(omada.map((s) => [s.attributes.ip, s]));
      list = all.filter((s) => s.attributes.ap_name !== undefined).map((s) => {
        const a = s.attributes, ap = a.connection === 'wired' ? viaAp.get(a.ip) : undefined;
        const kind = ap ? 'ap' : kindOf(a.connection);
        const sig = Number.isFinite(Number(a.signal)) && a.signal !== null ? `${a.signal} dBm` : '';
        const detail = ap ? `${ap.attributes.connected_ap} · ${label[kindOf(ap.attributes.ssid)]} · ${band(ap.attributes.band)}` : [band(a.band), sig].filter(Boolean).join(' · ');
        return { kind, entity: s.entity_id, k: name(s), v: [a.ip, detail].filter(Boolean).join(' · '), rc: ap && reconnectOf(ap.entity_id) };
      });
    } else {
      const dev = this._dev, mine = omada.filter((s) => [dev?.name_by_user, dev?.name, dev?.model].some((n) => n && String(n).toLowerCase().includes(String(s.attributes.connected_ap).toLowerCase())));
      list = (mine.length ? mine : omada).map((s) => ({ kind: kindOf(s.attributes.ssid), entity: s.entity_id, k: name(s), v: [s.attributes.ip, band(s.attributes.band)].filter(Boolean).join(' · '), rc: reconnectOf(s.entity_id) }));
    }
    if (only) list = list.filter((c) => c.kind === only);  // one network's clients (the By network tiles)
    const order = ['main', 'iot', 'guest', 'ap', 'wired'];
    const rows = [];
    for (const kind of order) {
      const group = list.filter((c) => c.kind === kind).sort((a, b) => a.k.localeCompare(b.k));
      if (!group.length) continue;
      rows.push({ group: `${label[kind]} · ${group.length}` }, ...group.map((c) => ({ icon: icon[kind], k: c.k, v: c.v, entity: c.entity, rc: c.rc })));
    }
    return { rows, count: list.length };
  }

  _render() {
    const root = this._root;
    if (!root || !this._hass) return;
    const dev = this._dev;
    root.querySelector('.title').textContent = this._config.name ?? PROFILE.title(this, dev);
    // Each part of the line under the name opens its entity (the firmware its update, the uptime its sensor);
    // a part without one can open a page instead (the router's firmware: its device page).
    const subHtml = PROFILE.sub(this, dev).map(([text, id, path]) => id ? `<span class="lnk" role="button" tabindex="0" data-more="${esc(id)}">${esc(text)}</span>` : path ? `<span class="lnk" role="button" tabindex="0" data-path="${esc(path)}">${esc(text)}</span>` : esc(text)).join(' · ');
    const subEl = root.querySelector('.sub');
    if (subEl.dataset.html !== subHtml) { subEl.dataset.html = subHtml; subEl.innerHTML = subHtml; }
    const pill = PROFILE.pill(this), pe = root.querySelector('.pill');
    pe.hidden = !pill;
    if (pill) { pe.classList.toggle('danger', !!pill.bad); pe.querySelector('ha-icon').setAttribute('icon', pill.icon); pe.querySelector('span').textContent = pill.text; }
    const board = root.querySelector('.board');
    board.classList.toggle('link', !!this._url());
    board.title = this._url() ? `Open ${this._url()}` : '';
    const g = PROFILE.gauges(this);
    this._gauge('cpu', g.cpu, g.cpuSub, 60, 85);
    this._gauge('ram', g.ram, g.ramSub, 75, 90);
    root.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('active', b.dataset.s === this._section));
    if (!dev) {
      const html = !REG_IDS || !this._map
        ? `<div class="tile wide"><ha-icon icon="mdi:timer-sand"></ha-icon><div><span class="k">Loading</span><span class="v">Finding the device…</span></div></div>`
        : `<div class="tile wide"><ha-icon icon="mdi:alert-circle-outline"></ha-icon><div><span class="k">Not found</span><span class="v">${esc(PROFILE.notFound)}</span></div></div>`;
      if (root.querySelector('.rows').innerHTML !== html) root.querySelector('.rows').innerHTML = html;
      return;
    }
    const tiles = this._tiles(this._section);
    const html = (this._msg ? `<div class="tile wide danger"><ha-icon icon="mdi:alert-circle-outline"></ha-icon><div><span class="k">Couldn't do that</span><span class="v">${esc(this._msg)}</span></div></div>` : '') + tiles.map((t) => this._tile(t)).join('');
    const rows = root.querySelector('.rows');
    if (rows.dataset.html !== html) {
      const same = rows.dataset.section === this._section;
      rows.dataset.section = this._section;
      // Same section: replace only the tiles that changed, so scrolling isn't interrupted.
      if (same) patchChildren(rows, html); else { rows.dataset.html = html; rows.innerHTML = html; }
      if (!same) { rows.scrollTop = 0; this._msg = undefined; }
      rows.classList.toggle('more', rows.scrollHeight > rows.clientHeight + 2);
      rows.classList.toggle('end', rows.scrollTop + rows.clientHeight >= rows.scrollHeight - 4);
    }
    this._size();
    this._pops = Object.fromEntries(tiles.filter((t) => t.pop).map((t) => [t.pop.id, t.pop]));
    this._renderPop();
  }

  /** The open pop-up (a tile with pop: {id, title, sub, rows}); its rows are tiles that open their entity. */
  _renderPop() {
    const box = this._root?.querySelector('.pop');
    if (!box) return;
    const p = this._pop && this._pops?.[this._pop];
    box.hidden = !p;
    if (!p) { delete box.dataset.pop; return; }
    const rows = p.rows.map((r) => {
      if (r.group) return `<div class="grp">${esc(r.group)}</div>`;
      if (r.qr) return `<div class="qrbox">${qrSvg(r.qr)}${r.label ? `<small>${esc(r.label)}</small>` : ''}</div>`;
      const ent = r.entity ?? (r.role ? this._map?.[r.role] : undefined);
      const armed = r.rc && this._rcArmed === r.rc, sent = r.rc && this._rcSent?.id === r.rc && Date.now() - this._rcSent.at < 8000;
      const copied = r.copy !== undefined && this._copied === r.copy && Date.now() - this._copiedAt < 2000;
      const cp = r.copy !== undefined ? `<button type="button" class="rc ${copied ? 'done' : ''}" data-copy="${esc(r.copy)}" title="Copy to the clipboard">${copied ? 'Copied' : 'Copy'}</button>` : '';
      const rc = r.rc ? `<button type="button" class="rc ${armed ? 'armed' : ''}" data-rc="${esc(r.rc)}" title="Disconnect it, so it connects again (to the strongest signal)">${armed ? 'Tap again' : sent ? 'Sent' : 'Reconnect'}</button>` : '';
      return `<div class="tile ${r.lvl || ''} ${ent ? 'link' : ''}" ${ent ? `data-entity="${esc(ent)}"` : ''}><ha-icon icon="${r.icon}"></ha-icon><div><span class="k">${esc(r.k)}</span><span class="v">${esc(r.v)}</span></div>${rc}${cp}</div>`;
    }).join('');
    const head = `<button type="button" class="back" data-back><ha-icon icon="mdi:arrow-left"></ha-icon><span>Back</span></button><b>${esc(p.title)}</b>${p.sub ? `<small>${esc(p.sub)}</small>` : ''}`;
    // The same pop-up stays in place while its values change: only the lines that changed are replaced,
    // so a list being scrolled keeps its position and its momentum.
    if (box.dataset.pop !== this._pop || !box.querySelector('.pop-list')) {
      box.dataset.pop = this._pop;
      box.innerHTML = `<div class="pop-head">${head}</div><div class="pop-list"></div>`;
    }
    const headEl = box.querySelector('.pop-head');
    if (headEl.dataset.html !== head) { headEl.dataset.html = head; headEl.innerHTML = head; }
    patchChildren(box.querySelector('.pop-list'), rows);
  }
}

/** Card editor: the device, the admin page address (opened from the photo), the name and the first section. */
class NetCardEditor extends HTMLElement {
  setConfig(config) { this._config = { ...config }; this._render(); }
  set hass(hass) { this._hass = hass; this._render(); }
  _render() {
    if (!this._hass || !this._config) return;
    if (!this._form) {
      this._form = document.createElement('ha-form');
      this._form.computeLabel = (s) => PROFILE.labels[s.name] ?? s.name;
      this._form.addEventListener('value-changed', (ev) => {
        const v = { ...ev.detail.value };
        Object.keys(v).forEach((k) => (v[k] === '' || v[k] === undefined) && delete v[k]);
        this._config = { type: this._config.type, ...v };
        this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: this._config }, bubbles: true, composed: true }));
      });
      this.appendChild(this._form);
    }
    // Home Assistant sends the editor a new hass on every state change; give the form a new schema or data only when
    // it really changed, so the form isn't rebuilt (and a field being typed in doesn't lose focus) several times a second.
    const setIf = (key, value) => { const json = JSON.stringify(value); if (this._form[`__${key}`] !== json) { this._form[`__${key}`] = json; this._form[key] = value; } };
    this._form.hass = this._hass;
    setIf('data', this._config);
    setIf('schema', [
      { name: 'device_id', selector: { device: { integration: PROFILE.integration } } },
      { name: 'url', selector: { text: { type: 'url' } } },
      { type: 'grid', name: '', schema: [
        { name: 'name', selector: { text: {} } },
        { name: 'section', selector: { select: { mode: 'dropdown', options: PROFILE.sections.map((s) => ({ value: s.id, label: s.label })) } } },
      ] },
    ]);
  }
}

customElements.get(PROFILE.tag) || customElements.define(PROFILE.tag, NetCard);
customElements.get(`${PROFILE.tag}-editor`) || customElements.define(`${PROFILE.tag}-editor`, NetCardEditor);
window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === PROFILE.tag)) window.customCards.push({ type: PROFILE.tag, name: PROFILE.cardName, description: PROFILE.description, preview: true });
console.info(`%c ${PROFILE.cardName.toUpperCase()} %c v${CARD_VERSION} `, `color:#fff;background:${PROFILE.accent};font-weight:700;padding:2px 4px;border-radius:3px 0 0 3px`, 'color:#fff;background:#333;padding:2px 4px;border-radius:0 3px 3px 0');

})();
/* ---- Shared look (hover glow, labels that fit) ---- */
(() => {
  const TAG = 'omada-ap-card';
  // Hover: anything you can tap gets a soft shadow and a ring in the card's own accent; tabs too.
  const CSS = `
    /* The shared design rules of these cards (one template for all of them):
       hover: --card-hover (a glow in the card's colour, a ring and a light fill); keyboard focus: the same ring;
       selected (a chosen tab, mode, option or day): --pick-bg / --pick-fg / --pick-ring, a light tint and ring in the card's colour;
       header: the logo 40px with --card-badge-radius corners, the title --card-title-size / --card-title-weight, the line under it --card-sub-size. */
    /* The logo in the header opens the device's page in Settings. */
    :is(.head, header) .badge { cursor: pointer; transition: box-shadow .2s ease; }
    /* The header logo and the device picture stay tappable but do not light up under the mouse. */
    /* An icon keeps its place while it loads, so the text beside it never gets narrower afterwards. */
    ha-icon:not([hidden]) { min-width: var(--mdc-icon-size, 24px); min-height: var(--mdc-icon-size, 24px); }
    :host { --card-glow: 0 4px 14px color-mix(in srgb, var(--rp-accent) 30%, transparent), 0 0 0 1px color-mix(in srgb, var(--rp-accent) 45%, transparent); --card-hover: var(--card-glow), inset 0 0 0 999px color-mix(in srgb, var(--primary-text-color) 6%, transparent); --pick-bg: color-mix(in srgb, var(--rp-accent) 20%, transparent); --pick-fg: color-mix(in srgb, var(--rp-accent) 65%, var(--primary-text-color)); --pick-ring: inset 0 0 0 1px color-mix(in srgb, var(--rp-accent) 45%, transparent); --card-title-size: 1.1rem; --card-title-weight: 500; --card-sub-size: .85rem; --card-badge-radius: 10px; }
    :where(button, [role="button"], [role="tab"], select, a[href], .tile.link, .act, .board.link) { -webkit-tap-highlight-color: transparent; transition: box-shadow .2s ease, background-color .2s ease, border-color .2s ease; }
    :where(button, [role="button"], [role="tab"], select, a[href], .tile.link, .act, .board.link):not(:disabled):not([disabled]):not(:where(.badge, .pic, .board)):hover { box-shadow: var(--card-hover); }
    /* Keyboard focus: the same ring on every card. */
    :where(button, [role="button"], [role="tab"], select, input, summary, a[href]):focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
  `;
  let sheet;
  const style = () => {
    if (!sheet && typeof CSSStyleSheet === 'function' && 'replaceSync' in CSSStyleSheet.prototype) {
      sheet = new CSSStyleSheet();
      sheet.replaceSync(CSS);
    }
    return sheet;
  };
  // Labels that would be cut with "…" shrink instead (down to 75%). Labels of the same kind in the same place
  // (every title in a tile, every value in a wide row, every tab name) share one size, so they never differ,
  // and that size only goes down while the card keeps its width, so changing values don't make it jump.
  const STATE = /^(off|on|link|active|armed|running|ok|warn|danger|more|end|hidden)$/;
  const kind = (el) => {
    const own = [...el.classList].filter((c) => !STATE.test(c)).sort().join('.');
    const box = el.parentElement?.closest('[class]');
    const where = box ? [...box.classList].filter((c) => !STATE.test(c)).sort().join('.') : '';
    // Labels share a size within one section (tab) of a card, not across sections.
    return `${el.closest('[data-section]')?.dataset.section ?? ''}|${el.localName}.${own}<${box?.localName ?? ''}.${where}`;
  };
  // Whether an element is a label that can be cut with "…" is looked up once per element.
  const LABEL = new WeakMap();
  const isLabel = (el) => {
    let v = LABEL.get(el);
    if (v === undefined) { const t = getComputedStyle(el).textOverflow; v = t === 'ellipsis'; if (t) LABEL.set(el, v); } // not kept while the card is off the page (no style yet)
    return v;
  };
  // s: { sizes, bases, outliers } per card. Only groups that are new or have a label cut are measured again,
  // so a redraw that changes a few values costs one layout, not a few per group.
  const fit = (root, s) => {
    if (!root.host?.isConnected) return; // a late frame after the card left the page measures nothing
    const groups = new Map();
    for (const el of root.querySelectorAll('*')) {
      if (el.style.fontSize && el.dataset.fit === undefined) continue;
      if (!isLabel(el) || !el.clientWidth) continue; // the cached style check first: only labels are measured
      const key = kind(el);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(el);
    }
    // 1) Writes only: a new label in a group that already has its size takes it straight away.
    for (const [key, els] of groups) {
      const size = s.sizes.get(key), base = s.bases.get(key);
      if (size === undefined || base === undefined) continue;
      for (const el of els) if (el.dataset.fit === undefined) { el.style.fontSize = size < base ? `${size}px` : ''; el.dataset.fit = ''; }
    }
    // 2) Reads only: which groups are new, or have a label that is cut now (other than one too long at any size).
    const todo = [...groups].filter(([key, els]) => !s.sizes.has(key)
      || els.some((el) => el.scrollWidth > el.clientWidth && !s.outliers.get(key)?.has(el.textContent)));
    // 3) Only those are fitted again.
    for (const [key, els] of todo) {
      els.forEach((el) => { el.style.fontSize = ''; });
      const base = parseFloat(getComputedStyle(els[0]).fontSize);
      let size = Math.min(s.sizes.get(key) ?? base, base);
      const set = () => els.forEach((el) => { el.style.fontSize = size < base ? `${size}px` : ''; el.dataset.fit = ''; });
      // A label too long to fit even at the smallest size is cut with "…" instead, and doesn't make the others smaller.
      const keep = size;
      size = base * 0.75; set();
      const fitting = els.filter((el) => el.scrollWidth <= el.clientWidth);
      s.outliers.set(key, new Set(els.filter((el) => !fitting.includes(el)).map((el) => el.textContent)));
      size = keep; set();
      while (fitting.some((el) => el.scrollWidth > el.clientWidth) && size > base * 0.75) { size -= 0.5; set(); }
      s.sizes.set(key, size); s.bases.set(key, base);
    }
  };
  // A link to this card (…?card=<tag>, and &entity=<id> when the page has more than one) scrolls to it and
  // makes it glow once; the dashboard's pop-ups use it to jump to a device's own page.
  const focus = (card) => {
    const q = new URLSearchParams(location.search);
    if (q.get('card') !== TAG) return;
    const want = q.get('entity');
    if (want && card._config?.entity !== want) return;
    setTimeout(() => {
      if (!card.isConnected) return;
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      // Cards above it can still be loading and grow, which pushes this one away: keep it in the middle while the
      // page settles (about 3 seconds), and stop as soon as the user scrolls, taps or types.
      let held = true;
      const release = () => { held = false; };
      for (const ev of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(ev, release, { once: true, passive: true });
      for (const t of [700, 1300, 2000, 3000]) setTimeout(() => {
        if (!held || !card.isConnected) return;
        const r = card.getBoundingClientRect();
        if (Math.abs(r.top + r.height / 2 - innerHeight / 2) > 80) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, t);
      const ring = 'color-mix(in srgb, var(--primary-color) 70%, transparent)';
      card.animate([{ boxShadow: '0 0 0 0 transparent' }, { boxShadow: `0 0 0 3px ${ring}`, offset: 0.25 }, { boxShadow: `0 0 0 3px ${ring}`, offset: 0.7 }, { boxShadow: '0 0 0 0 transparent' }], { duration: 2200, easing: 'ease-out' });
      q.delete('card'); q.delete('entity');
      history.replaceState(history.state, '', `${location.pathname}${q.toString() ? `?${q}` : ''}${location.hash}`);
    }, 450);
  };
  // Tapping the logo in the header opens the device's page in Settings (its integration, entities and logs).
  const deviceOf = (card) => {
    const direct = card._dev?.id ?? card._device?.id;
    if (direct) return direct;
    const entities = (card._hass ?? card.hass)?.entities ?? {};
    const ids = [];
    const take = (v) => { if (typeof v === 'string' && /^[a-z_]+\.[a-z0-9_]+$/.test(v) && !ids.includes(v)) ids.push(v); };
    for (const src of [card._entity, card._config?.entity, card._config, card._c, card._roles, card._map, card._entities]) {
      if (src && typeof src === 'object') Object.values(src).forEach(take); else take(src);
    }
    return ids.map((id) => entities[id]?.device_id).find(Boolean);
  };
  const openDevice = (card, ev) => {
    const badge = ev.composedPath().find((el) => el instanceof Element && el.classList.contains('badge') && el.closest('.head, header'));
    // A card can name its own page (the Raspberry Pi card opens the hardware page); otherwise the device's page.
    const id = badge && !card._logoPath && deviceOf(card);
    const path = badge && (card._logoPath ?? (id ? `/config/devices/device/${id}` : undefined));
    if (!path) return;
    ev.stopPropagation();
    history.pushState(null, '', path);
    window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
  };
  const setup = (card) => {
    const root = card.shadowRoot;
    if (!root || card.__shared) return !!card.__shared;
    card.__shared = true;
    const s = style();
    if (s && !root.adoptedStyleSheets.includes(s)) root.adoptedStyleSheets = [...root.adoptedStyleSheets, s];
    // New text is fitted before the browser draws it, so a label never shows big and then shrinks.
    // A new card width (the dashboard laying itself out while it loads, a turned phone) starts the sizes over
    // straight away, also before the browser draws, and so does the font finishing loading.
    const sizes = { sizes: new Map(), bases: new Map(), outliers: new Map() };
    const later = () => { sizes.sizes.clear(); sizes.bases.clear(); sizes.outliers.clear(); fit(root, sizes); };
    // The second look, a frame later, catches an icon or font that finished loading; it only measures what changed.
    let next = 0;
    card.__sharedObs = [new MutationObserver(() => { fit(root, sizes); cancelAnimationFrame(next); next = requestAnimationFrame(() => fit(root, sizes)); }), new ResizeObserver(later)];
    card.__sharedObs[0].observe(root, { childList: true, subtree: true, characterData: true });
    card.__sharedObs[1].observe(card);
    later();
    document.fonts?.ready?.then(() => { if (card.isConnected) later(); });
    card.__focus = () => focus(card);
    window.addEventListener('location-changed', card.__focus);
    focus(card);
    if (!root.__deviceLink) { root.__deviceLink = true; root.addEventListener('click', (ev) => openDevice(card, ev)); }
    return true;
  };
  // The browser reads a card's connectedCallback once, when the card is defined, so the wrap below does not reach
  // cards on the dashboard; the first hass does. Home Assistant hands it over before the card is on the page, so
  // the card is looked at again every frame until it is (at most ~2 s): the labels are fitted before the first draw.
  const whenOn = (card, n = 0) => {
    if (card.__shared || card.__sharedWait && n === 0) return;
    card.__sharedWait = true;
    if ((card.isConnected && setup(card)) || n > 120 || typeof requestAnimationFrame !== 'function') { card.__sharedWait = false; return; }
    requestAnimationFrame(() => { card.__sharedWait = false; whenOn(card, n + 1); });
  };
  const patch = (C) => {
    if (!C || C.prototype.__sharedLook) return;
    C.prototype.__sharedLook = true;
    const connected = C.prototype.connectedCallback;
    const disconnected = C.prototype.disconnectedCallback;
    C.prototype.connectedCallback = function (...args) {
      const result = connected?.apply(this, args);
      if (!setup(this)) requestAnimationFrame(() => setup(this));
      return result;
    };
    C.prototype.disconnectedCallback = function (...args) {
      this.__sharedObs?.forEach((o) => o.disconnect());
      if (this.__focus) window.removeEventListener('location-changed', this.__focus);
      this.__shared = false;
      return disconnected?.apply(this, args);
    };
    // A card whose shadow root is made after it's attached (on the first hass) is picked up here.
    const hassDesc = Object.getOwnPropertyDescriptor(C.prototype, 'hass');
    if (hassDesc?.set) {
      Object.defineProperty(C.prototype, 'hass', {
        ...hassDesc,
        set(value) { hassDesc.set.call(this, value); if (!this.__shared) whenOn(this); },
      });
    }
  };
  if (customElements.get(TAG)) patch(customElements.get(TAG));
  else customElements.whenDefined(TAG).then(() => patch(customElements.get(TAG)));
})();
/* ---- end shared look ---- */
