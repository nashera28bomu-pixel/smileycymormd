'use strict';
/**
 * SMILEY CYMOR MD — View-once toolkit
 *
 *  .vv            reveal the quoted view-once to THIS chat
 *  .vv2 / .vvx    reveal the quoted view-once privately (bot owner's DM) — owner only
 *  😍 😂 ❤️ …      owner replies to a view-once with one of these emojis → silently sent to DM
 *  .antiviewonce  on | off | pm | gc | status — auto-forward every incoming view-once to the owner
 *
 * Why it is reliable: WhatsApp's media keys for a view-once can stop working after it
 * has been opened, so EVERY incoming view-once is downloaded the moment it arrives and
 * kept in data/viewonce (last 150 items). .vv reads that copy first and only falls back
 * to the quoted message / message store when the copy is missing.
 */
const fs = require('fs');
const path = require('path');
const { downloadContentFromMessage, jidNormalizedUser } = require('@whiskeysockets/baileys');
const features = require('../lib/features');
const gstore = require('../lib/gstore');
const brand = require('../brand');

const DIR = path.join(__dirname, '..', 'data', 'viewonce');
const KEEP = 150;
const MAX_BYTES = 60 * 1024 * 1024;
try { fs.mkdirSync(DIR, { recursive: true }); } catch {}

// ── message helpers ──────────────────────────────────────────────────────────
const WRAPPERS = ['ephemeralMessage', 'viewOnceMessage', 'viewOnceMessageV2', 'viewOnceMessageV2Extension', 'documentWithCaptionMessage', 'editedMessage'];
const VO_WRAPPERS = new Set(['viewOnceMessage', 'viewOnceMessageV2', 'viewOnceMessageV2Extension']);
const MEDIA = { imageMessage: 'image', videoMessage: 'video', audioMessage: 'audio' };

/** Peel wrappers; returns { node, type, viewOnce } for the first media node, or null. */
function findViewOnce(message) {
  let cur = message, viewOnce = false;
  for (let i = 0; i < 6 && cur; i++) {
    const wrap = WRAPPERS.find(w => cur[w]?.message);
    if (!wrap) break;
    if (VO_WRAPPERS.has(wrap)) viewOnce = true;
    cur = cur[wrap].message;
  }
  if (!cur) return null;
  for (const key of Object.keys(MEDIA)) {
    const node = cur[key];
    if (node && (viewOnce || node.viewOnce === true)) return { node, type: MEDIA[key], key, viewOnce: true };
  }
  return null;
}

async function download(node, type) {
  const stream = await downloadContentFromMessage(node, type);
  const chunks = []; let size = 0;
  for await (const c of stream) { size += c.length; if (size > MAX_BYTES) throw new Error('file too large'); chunks.push(c); }
  return Buffer.concat(chunks);
}

// ── cache ────────────────────────────────────────────────────────────────────
const safeId = id => String(id || '').replace(/[^\w-]/g, '');
function saveToCache(id, buf, meta) {
  const base = path.join(DIR, safeId(id));
  fs.writeFileSync(base + '.bin', buf);
  fs.writeFileSync(base + '.json', JSON.stringify(meta));
  const files = fs.readdirSync(DIR).filter(f => f.endsWith('.json')).map(f => ({ f, t: fs.statSync(path.join(DIR, f)).mtimeMs })).sort((a, b) => b.t - a.t);
  for (const old of files.slice(KEEP)) {
    for (const ext of ['.json', '.bin']) { try { fs.unlinkSync(path.join(DIR, old.f.replace(/\.json$/, ext))); } catch {} }
  }
}
function readCache(id) {
  try {
    const base = path.join(DIR, safeId(id));
    return { buf: fs.readFileSync(base + '.bin'), meta: JSON.parse(fs.readFileSync(base + '.json', 'utf8')) };
  } catch { return null; }
}

// ── sending ──────────────────────────────────────────────────────────────────
const ownerJid = client => jidNormalizedUser(client.user.id);

async function sendMedia(client, jid, type, buf, meta, caption, quoted) {
  const opts = quoted ? { quoted } : {};
  if (type === 'image') return client.sendMessage(jid, { image: buf, caption }, opts);
  if (type === 'video') return client.sendMessage(jid, { video: buf, caption, mimetype: meta.mimetype || 'video/mp4' }, opts);
  return client.sendMessage(jid, { audio: buf, mimetype: meta.mimetype || 'audio/ogg; codecs=opus', ptt: !!meta.ptt }, opts);
}

/** Find the quoted view-once (cache → quoted payload → message store) and return { buf, type, meta }. */
async function fetchQuoted(client, m, store) {
  const qid = m.quoted?.id;
  if (qid) {
    const hit = readCache(qid);
    if (hit) return { buf: hit.buf, type: hit.meta.type, meta: hit.meta };
  }
  const candidates = [m.msg?.contextInfo?.quotedMessage];
  if (qid && store?.loadMessage) {
    try { candidates.push((await store.loadMessage(m.chat, qid, client))?.message); } catch {}
  }
  for (const msg of candidates) {
    if (!msg) continue;
    const found = findViewOnce(msg);
    if (!found) continue;
    const buf = await download(found.node, found.type);
    return { buf, type: found.type, meta: { type: found.type, mimetype: found.node.mimetype, ptt: !!found.node.ptt, caption: found.node.caption || '' } };
  }
  return null;
}

const LABEL = '👁️ *ᴠɪᴇᴡ-ᴏɴᴄᴇ ᴜɴʟᴏᴄᴋᴇᴅ* • ' + brand.name;

async function reveal(client, m, toJid, store) {
  if (!m.quoted) return m.reply('↩️ Reply to a view-once photo, video or voice note with this command.');
  let got;
  try { got = await fetchQuoted(client, m, store); }
  catch (e) { return m.reply('❌ Could not unlock it: ' + e.message); }
  if (!got) return m.reply('❌ That is not a view-once I can read (or it was sent before the bot saw it and WhatsApp no longer serves it).');
  const cap = `${LABEL}${got.meta.caption ? '\n\n' + got.meta.caption : ''}`;
  await sendMedia(client, toJid, got.type, got.buf, got.meta, cap, toJid === m.chat ? m : null);
  if (toJid !== m.chat) await client.sendMessage(m.chat, { react: { text: '✅', key: m.key } }).catch(() => {});
}

// ── hook: capture every incoming view-once ───────────────────────────────────
features.onMessage('viewonce-capture', async (client, m, ctx) => {
  if (!m.message || m.chat === 'status@broadcast') return;
  const found = findViewOnce(m.message);
  if (!found) return;
  let buf;
  try { buf = await download(found.node, found.type); } catch (e) { return console.error('[viewonce] capture failed:', e.message); }
  const meta = {
    type: found.type, mimetype: found.node.mimetype, ptt: !!found.node.ptt, caption: found.node.caption || '',
    from: ctx.sender, chat: m.chat, group: ctx.groupName || '', name: ctx.pushname, at: Date.now(),
  };
  try { saveToCache(m.id, buf, meta); } catch (e) { console.error('[viewonce] cache failed:', e.message); }

  // auto-forward to the owner (antiviewonce)
  const mode = gstore.get('antiviewonce', 'off');
  if (mode === 'off' || m.fromMe) return;
  if (mode === 'pm' && m.isGroup) return;
  if (mode === 'gc' && !m.isGroup) return;
  const who = '@' + String(ctx.sender).split('@')[0];
  const where = m.isGroup ? `👥 ${ctx.groupName || 'group'}` : '💬 private chat';
  const caption = `${LABEL}\n\n👤 ${who}\n${where}${meta.caption ? '\n\n' + meta.caption : ''}`;
  try {
    const to = ownerJid(client);
    if (found.type === 'audio') await client.sendMessage(to, { text: `${LABEL}\n\n👤 ${who}\n${where}`, mentions: [ctx.sender] });
    if (found.type === 'image') await client.sendMessage(to, { image: buf, caption, mentions: [ctx.sender] });
    else if (found.type === 'video') await client.sendMessage(to, { video: buf, caption, mimetype: meta.mimetype || 'video/mp4', mentions: [ctx.sender] });
    else await client.sendMessage(to, { audio: buf, mimetype: meta.mimetype || 'audio/ogg; codecs=opus', ptt: meta.ptt });
  } catch (e) { console.error('[viewonce] forward failed:', e.message); }
});

// ── commands ─────────────────────────────────────────────────────────────────
const EMOJI = ['😂', '😍', '🌚', '🌝', '😊', '😉', '🙄', '☑️', '💯', '😅', '🫠', '🙂', '🥰', '😘', '🤩', '😙', '🤢', '🤔', '🫣', '❤️', '🔥', '👀', '🤭', '😈'];

module.exports = [
  {
    command: ['vv'],
    aliases: ['retrieve', 'viewonce', 'unlock'],
    description: 'Unlock a view-once photo / video / voice note (reply to it)',
    category: 'media',
    handler: async (client, m, { store }) => reveal(client, m, m.chat, store),
  },
  {
    command: ['vv2'],
    aliases: ['vvx', 'vvdm', 'mmh', 'uhm'],
    noprefix: EMOJI,
    description: 'Unlock a view-once secretly — sent to the bot owner DM (owner only)',
    category: 'media',
    handler: async (client, m, { Owner, store }) => {
      if (!Owner || !m.quoted) return;
      await reveal(client, m, ownerJid(client), store);
    },
  },
  {
    command: ['antiviewonce'],
    aliases: ['avo', 'antivv'],
    description: 'Auto-forward incoming view-once media to the owner (on/off/pm/gc/status)',
    category: 'settings',
    handler: async (client, m, { Owner, NotOwner, text, prefix }) => {
      if (!Owner) return m.reply(NotOwner);
      const a = (text || '').trim().toLowerCase();
      const cur = gstore.get('antiviewonce', 'off');
      if (!a || a === 'status') {
        const n = fs.readdirSync(DIR).filter(f => f.endsWith('.json')).length;
        return m.reply(`👁️ *Anti-ViewOnce*: *${cur.toUpperCase()}*\n📦 ${n} view-once item(s) saved\n\nUse: ${prefix}antiviewonce on | off | pm | gc\n• on = everywhere\n• pm = private chats only\n• gc = groups only`);
      }
      const map = { on: 'all', all: 'all', off: 'off', pm: 'pm', dm: 'pm', gc: 'gc', group: 'gc' };
      if (!map[a]) return m.reply(`Use: ${prefix}antiviewonce on | off | pm | gc | status`);
      gstore.set('antiviewonce', map[a]);
      m.reply(`✅ Anti-ViewOnce is now *${map[a] === 'all' ? 'ON (everywhere)' : map[a] === 'off' ? 'OFF' : map[a] === 'pm' ? 'ON (private chats)' : 'ON (groups)'}*`);
    },
  },
];

module.exports._findViewOnce = findViewOnce; // exposed for tests only
