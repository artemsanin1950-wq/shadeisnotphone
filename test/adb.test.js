'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { parseAdbDevices, parseMdnsServices, parseWifiIp, normalizeUrl } = require('../src/core/adb');

const SAMPLE = [
  'List of devices attached',
  'R3CW5027HRJ            device product:dm2qksx model:SM_S916N device:dm2q transport_id:1',
  '192.168.0.102:40867    device product:dm2qksx model:SM_S916N device:dm2q transport_id:2',
  'emulator-5554          unauthorized transport_id:3',
  '',
].join('\n');

test('parses USB and Wi-Fi transports', () => {
  const devices = parseAdbDevices(SAMPLE);
  assert.equal(devices.length, 3);
  assert.equal(devices[0].serial, 'R3CW5027HRJ');
  assert.equal(devices[0].type, 'usb');
  assert.equal(devices[0].model, 'SM S916N');
  assert.equal(devices[0].transportId, 1);
  assert.equal(devices[1].type, 'wifi');
  assert.equal(devices[1].state, 'device');
  assert.equal(devices[2].state, 'unauthorized');
});

test('parses mdns tls-connect services', () => {
  const text = 'List of discovered mdns services\nadb-R3CW-OLZcsZ\t_adb-tls-connect._tcp\t192.168.0.102:40867\n';
  assert.deepEqual(parseMdnsServices(text), ['192.168.0.102:40867']);
  assert.deepEqual(parseMdnsServices('adb-x _adb-tls-pairing._tcp 192.168.0.102:37001'), []);
});

test('parses the phone Wi-Fi IP from ip route or ip addr', () => {
  assert.equal(parseWifiIp('default via 192.168.0.1 dev wlan0 proto dhcp src 192.168.0.102 metric 600'), '192.168.0.102');
  assert.equal(parseWifiIp('inet 10.0.0.5/24 brd 10.0.0.255 scope global wlan0'), '10.0.0.5');
  assert.equal(parseWifiIp('nothing here'), null);
});

test('normalizeUrl adds https only when the scheme is missing', () => {
  assert.equal(normalizeUrl('example.com/a'), 'https://example.com/a');
  assert.equal(normalizeUrl('https://example.com'), 'https://example.com');
  assert.equal(normalizeUrl('tg://resolve?domain=shadeisreal'), 'tg://resolve?domain=shadeisreal');
});
