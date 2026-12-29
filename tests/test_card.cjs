// Node unit tests for the shipped card file (no browser needed): node --test tests/
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

class FakeElement { attachShadow() { this.shadowRoot = { innerHTML: '', querySelector: () => null, querySelectorAll: () => [], addEventListener() {} }; return this.shadowRoot; } addEventListener() {} }
const context = vm.createContext({
  HTMLElement: FakeElement, console: { info() {}, warn() {} }, window: { customCards: [] }, document: { createElement: () => new FakeElement() },
  customElements: { get: () => undefined, define() {}, whenDefined: () => new Promise(() => {}) }, CustomEvent: class {}, setTimeout, clearTimeout, setInterval, clearInterval,
});
const source = fs.readFileSync(path.join(__dirname, '../dist/omada-ap-card.js'), 'utf8');
// Hand the card's profile (inside its IIFE) to the test.
vm.runInContext(source.replace('customElements.get(PROFILE.tag) || customElements.define(PROFILE.tag, NetCard);', '$& globalThis.__PROFILE = PROFILE;'), context);
const PROFILE = context.__PROFILE;

/** A card stand-in with the AP's entities, as the card resolves them (role → entity id). */
const fakeCard = (states) => {
  const map = Object.fromEntries(Object.keys(states).map((role) => [role, `x.${role}`]));
  const byId = Object.fromEntries(Object.entries(states).map(([role, state]) => [`x.${role}`, { entity_id: `x.${role}`, state: String(state), attributes: {} }]));
  return {
    _map: map, _dev: { name: 'EAP773' }, _hass: { states: byId, entities: {} },
    _s(role) { return this._map[role] ? byId[this._map[role]] : undefined; },
    _n(role) { const v = Number(this._s(role)?.state); return Number.isFinite(v) ? v : undefined; },
    _on(role) { return this._s(role)?.state === 'on'; },
    _clientList: () => ({ count: 0, rows: [] }),
  };
};
const tiles = (id, card) => PROFILE.sections.find((s) => s.id === id).tiles(card).filter(Boolean);
const keys = (list) => list.map((t) => t.k).filter(Boolean);

test('version is 1.2.0', () => assert.match(source, /CARD_VERSION = '1\.2\.0'/));

test('a Wi-Fi 6E / 7 access point shows its 6 GHz radio, airtime and interference', () => {
  const c = fakeCard({ radio24: 'on', radio5: 'on', radio6: 'off', tx24: 5, rx24: 3, tx5: 10, rx5: 4, tx6: 2, rx6: 1, int24: 20, int5: 8, int6: 1, c24: 3, c5: 6, c6: 0 });
  const wifi = tiles('wifi', c);
  const k = keys(wifi);
  assert.ok(k.includes('6 GHz radio'));
  assert.equal(wifi.find((t) => t.k === '6 GHz radio').v, 'Off');
  assert.equal(wifi.find((t) => t.k === '6 GHz radio').toggle, 'radio6');
  assert.ok(k.includes('6 GHz airtime used'));
  assert.ok(k.includes('6 GHz interference'));
  // The 6 GHz band shows under Clients even with no 6 GHz clients yet, because the AP has that radio.
  assert.ok(keys(tiles('clients', c)).includes('6 GHz'));
});

test('a tri-band access point shows its second 5 GHz radio', () => {
  const c = fakeCard({ radio24: 'on', radio5: 'on', radio52: 'on', tx52: 7, rx52: 2, int52: 3, c24: 1, c5: 1, c52: 0 });
  const k = keys(tiles('wifi', c));
  assert.ok(k.includes('5 GHz (2) radio') && k.includes('5 GHz (2) airtime used') && k.includes('5 GHz (2) interference'));
  assert.ok(keys(tiles('clients', c)).includes('5 GHz (2)'));
});

test('a dual-band access point is unchanged: no 6 GHz or second 5 GHz tiles', () => {
  const c = fakeCard({ radio24: 'on', radio5: 'on', tx24: 5, rx24: 3, tx5: 10, rx5: 4, int24: 20, int5: 8, c24: 3, c5: 6 });
  const k = keys(tiles('wifi', c));
  assert.ok(k.includes('2.4 GHz radio') && k.includes('5 GHz radio'));
  assert.ok(!k.some((x) => /6 GHz|5 GHz \(2\)/.test(x)));
  assert.ok(!keys(tiles('clients', c)).some((x) => /6 GHz|5 GHz \(2\)/.test(x)));
});

test('the entity map finds the 6 GHz and second 5 GHz switches and load sensors', () => {
  const ent = (translation_key, entity_id) => ({ platform: 'omada_open_api', translation_key, entity_id });
  assert.ok(PROFILE.keys.radio6(ent('radio_6g', 'switch.ap_6g')));
  assert.ok(PROFILE.keys.radio52(ent('radio_5g2', 'switch.ap_5g2')));
  assert.ok(PROFILE.keys.tx6(ent('radio_tx_util_6g', 'sensor.a')) && PROFILE.keys.int6(ent('radio_inter_util_6g', 'sensor.b')));
  assert.ok(PROFILE.keys.rx52(ent('radio_rx_util_5g2', 'sensor.c')));
});

test('every clients tile opens its own list', () => {
  // Clients on the main Wi-Fi and on the guest network: "All clients", "Wi-Fi" and "Guests" each get their own pop-up.
  const c = fakeCard({ clients: 3, wireless: 2, guest: 1, c24: 1, c5: 2 });
  const rows = { main: [{ k: 'Phone' }, { k: 'Laptop' }], guest: [{ k: 'Visitor' }] };
  c._clientList = (only) => { const r = only ? rows[only] ?? [] : [...rows.main, ...rows.guest]; return { count: r.length, rows: r }; };
  const pops = tiles('clients', c).filter((t) => t.pop).map((t) => t.pop);
  const ids = [...pops].map((p) => p.id);
  assert.deepEqual(ids, ['clients_all', 'clients_main', 'clients_guest']);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(pops.find((p) => p.id === 'clients_all').rows.length, 3);
  assert.equal(pops.find((p) => p.id === 'clients_main').title, 'Wi-Fi devices');
  // The pop-up size rule matches all of them.
  assert.match(source, /\.pop\[data-pop\^="clients"\] \{ height:/);
});
