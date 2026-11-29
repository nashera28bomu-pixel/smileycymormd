'use strict';
/** SMILEY CYMOR MD — tiny JSON economy store. Resets if the host wipes the
 * filesystem on restart (e.g. a free Heroku dyno) since there is no database. */
const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '..', 'data', 'economy.json');
let cache = null;
let dirty = false;

function load() {
  if (cache) return cache;
  try { cache = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { cache = {}; }
  return cache;
}

function save() {
  if (!dirty) return;
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify(load()));
    dirty = false;
  } catch (e) { console.error('[wallet] save failed:', e.message); }
}
const _timer = setInterval(save, 5000);
if (_timer.unref) _timer.unref();

function user(jid) {
  const db = load();
  if (!db[jid]) {
    db[jid] = { wallet: 100, bank: 0, daily: 0, weekly: 0, work: 0, rob: 0, wins: 0 };
    dirty = true;
  }
  return db[jid];
}

function markDirty() { dirty = true; }
function all() { return load(); }
function key(jid, field) { return user(jid)[field]; }

module.exports = { user, save, markDirty, all, key };
