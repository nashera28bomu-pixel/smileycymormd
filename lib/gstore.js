'use strict';
/**
 * SMILEY CYMOR MD — tiny JSON key/value store for feature toggles & per-chat data.
 * Works on panels, Render, Heroku (file is recreated if the disk is wiped).
 *   store.get('antispam:1203@g.us', 'off')   store.set(key, value)   store.del(key)
 *   store.all('warn:')  -> { 'warn:chat:user': 2, ... }  (prefix scan)
 */
const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '..', 'data');
const FILE = path.join(DIR, 'gstore.json');
let data = {};
let timer = null;

try {
  fs.mkdirSync(DIR, { recursive: true });
  if (fs.existsSync(FILE)) data = JSON.parse(fs.readFileSync(FILE, 'utf8')) || {};
} catch { data = {}; }

function flush() {
  timer = null;
  try { fs.writeFileSync(FILE, JSON.stringify(data)); } catch (e) { console.error('[gstore] save failed:', e.message); }
}
const save = () => { if (!timer) timer = setTimeout(flush, 400); };
process.on('exit', () => { if (timer) flush(); });

module.exports = {
  get: (k, d) => (k in data ? data[k] : d),
  set: (k, v) => { data[k] = v; save(); return v; },
  del: k => { delete data[k]; save(); },
  all: (prefix = '') => Object.fromEntries(Object.entries(data).filter(([k]) => k.startsWith(prefix))),
  has: k => k in data,
};
