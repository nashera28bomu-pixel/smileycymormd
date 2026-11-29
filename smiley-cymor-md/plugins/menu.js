'use strict';

const fs = require('fs');
const path = require('path');
const brand = require('../brand');
const { sc, bi, bold } = require('../lib/fonts');

const cmdName = n => (n || '').toLowerCase();

// ─── Category themes: every category gets its own colour + icon ──────────────
const THEMES = {
  ai:        { icon: '🤖', dot: '🟣', title: 'AI & CHAT' },
  downloads: { icon: '📥', dot: '🟢', title: 'DOWNLOADS' },
  media:     { icon: '🎬', dot: '🟠', title: 'MEDIA STUDIO' },
  converter: { icon: '🔄', dot: '🔵', title: 'CONVERTERS' },
  coding:    { icon: '💻', dot: '⚫', title: 'CODING' },
  utility:   { icon: '🛠️', dot: '🟡', title: 'UTILITIES' },
  tools:     { icon: '🧰', dot: '🟡', title: 'SMART TOOLS' },
  owner:     { icon: '👑', dot: '🔴', title: 'OWNER ZONE' },
  group:     { icon: '👥', dot: '🔵', title: 'GROUP POWER' },
  chats:     { icon: '💬', dot: '🔵', title: 'CHAT CONTROL' },
  effects:   { icon: '✨', dot: '🟣', title: 'EFFECTS' },
  football:  { icon: '⚽', dot: '🟢', title: 'FOOTBALL' },
  stalk:     { icon: '🔎', dot: '🟤', title: 'SEARCH & STALK' },
  games:     { icon: '🎮', dot: '🟢', title: 'GAMES & FUN' },
  economy:   { icon: '💰', dot: '🟡', title: 'ECONOMY' },
  anime:     { icon: '🎴', dot: '🟣', title: 'ANIME' },
  fun:       { icon: '🎉', dot: '🟠', title: 'FUN & JOKES' },
  others:    { icon: '🎲', dot: '🟠', title: 'FUN & MORE' },
  misc:      { icon: '📦', dot: '⚪', title: 'MISC' },
};
// showcase order — deliberately not alphabetical / not the same order other
// bots ship with, so the layout reads as our own.
const ORDER = ['games', 'economy', 'anime', 'ai', 'downloads', 'media', 'tools', 'fun', 'converter', 'effects', 'utility', 'group', 'chats', 'football', 'stalk', 'coding', 'others', 'owner', 'misc'];
const theme = c => THEMES[c] || { icon: '📌', dot: '⚪', title: c.toUpperCase() };

// ─── Data helpers ────────────────────────────────────────────────────────────
function collectCommands() {
  const byCategory = {};
  const files = fs.readdirSync(__dirname).filter(f => f.endsWith('.js') && f !== 'menu.js');
  for (const file of files) {
    try {
      const list = require(path.join(__dirname, file));
      for (const plugin of (Array.isArray(list) ? list : [list])) {
        const cat = plugin.category || 'misc';
        const cmds = Array.isArray(plugin.command) ? plugin.command : [plugin.command];
        if (!cmds[0]) continue;
        (byCategory[cat] = byCategory[cat] || []).push({
          name: cmdName(cmds[0]),
          aliases: plugin.aliases || [],
          description: plugin.description || '',
        });
      }
    } catch {}
  }
  for (const k of Object.keys(byCategory)) byCategory[k].sort((a, b) => a.name.localeCompare(b.name));
  return byCategory;
}

const sortedCats = by => [...Object.keys(by)].sort((a, b) => {
  const ia = ORDER.indexOf(a), ib = ORDER.indexOf(b);
  return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
});

function nairobi() {
  const now = new Date();
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Africa/Nairobi' }).format(now)) % 24;
  const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Nairobi' }).format(now);
  const date = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Africa/Nairobi' }).format(now);
  const greet = hour < 5 ? '🌙 Still up' : hour < 12 ? '🌅 Rise and shine' : hour < 17 ? '☀️ Good afternoon' : hour < 21 ? '🌇 Good evening' : '🌙 Good night';
  return { time, date, greet };
}

function uptimeStr(sec) {
  sec = Math.floor(sec);
  const d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  return `${d ? d + 'd ' : ''}${h}h ${m}m ${s}s`;
}

// ─── Layout builders — one banner, one bot card, one showcase, all in a single message ──
function headerCard({ pushname, mode, prefix, total, cats, Rspeed }) {
  const t = nairobi();
  const mem = (process.memoryUsage().rss / 1048576).toFixed(0);
  return [
    `╭─━━━━━━━━━━━━━━━━━━━━━━━─╮`,
    `   🌈 ${bi('SMILEY CYMOR MD')} 🌈`,
    `   ✨ ${sc(brand.motto)} ✨`,
    `╰─━━━━━━━━━━━━━━━━━━━━━━━─╯`,
    ``,
    `${t.greet}, *${pushname}*! 👋`,
    ``,
    `┏━━〔 🔮 *BOT CARD* 〕━━┓`,
    `┃ 👑 Owner    ➜ ${brand.owner}`,
    `┃ 🛡️ Mode     ➜ ${String(mode).toUpperCase()}`,
    `┃ 🎯 Prefix   ➜ [ ${prefix} ]`,
    `┃ 🧩 Commands ➜ ${total} • ${cats} cats`,
    `┃ ⏱️ Uptime   ➜ ${uptimeStr(process.uptime())}`,
    `┃ 💾 RAM      ➜ ${mem} MB`,
    `┃ 🕒 Time     ➜ ${t.time} (Nairobi)`,
    `┗━━━━━━━━━━━━━━━━━━━━━━┛`,
  ].join('\n');
}

function showcase(by, ctx) {
  const cats = sortedCats(by);
  let out = '';
  for (const cat of cats) {
    const th = theme(cat);
    const list = by[cat];
    const shown = list.slice(0, 9);
    out += `\n╭──〔 ${th.icon} *${th.title}* 〕──╮\n`;
    for (const c of shown) out += `│ ${th.dot} ${ctx.prefix}${c.name}\n`;
    if (list.length > shown.length) out += `│ ➕ ${list.length - shown.length} more → ${ctx.prefix}menu ${cat}\n`;
    out += `╰────────────────────╯\n`;
  }
  out += `\n💡 *Tip*: ${ctx.prefix}menu <category> for full details\n`;
  out += `   e.g. ${ctx.prefix}menu downloads   •   ${ctx.prefix}menu all\n\n`;
  out += `━━━━━━━━━━━━━━━━━━━━━━\n`;
  out += `😄 ${bi('SMILEY CYMOR MD')} • ${sc(brand.motto)}\n`;
  out += `⚡ ${sc('crafted by ' + brand.poweredBy)}`;
  return out;
}

function fullList(by, ctx) {
  const cats = sortedCats(by);
  let out = `╭──〔 📜 *ALL COMMANDS* 〕──╮\n`;
  for (const cat of cats) {
    const th = theme(cat);
    out += `\n${th.icon} *${th.title}* (${by[cat].length})\n`;
    out += by[cat].map(c => `${th.dot} ${ctx.prefix}${c.name}`).join('\n') + '\n';
  }
  out += `\n😄 ${bi('SMILEY CYMOR MD')} • ${sc(brand.motto)}`;
  return out;
}

function categoryMenu(cat, list, ctx) {
  const th = theme(cat);
  let out = `╭──〔 ${th.icon} *${th.title}* 〕──╮\n`;
  out += `│ ${th.dot} ${list.length}${list.length === 1 ? ' command' : ' commands'}\n╰────────────────────╯\n\n`;
  for (const c of list) {
    out += `${th.dot} *${ctx.prefix}${c.name}*\n`;
    if (c.description) out += `   ↳ _${c.description}_\n`;
    if (c.aliases.length) out += `   ↳ also: ${c.aliases.slice(0, 4).map(a => ctx.prefix + a).join(', ')}\n`;
  }
  out += `\n😄 ${bi('SMILEY CYMOR MD')} • ${sc(brand.motto)}`;
  return out;
}

// ─── Media ───────────────────────────────────────────────────────────────────
const MEDIA_DIR = path.join(__dirname, '..', 'media');
function readMedia(video) {
  try { return fs.readFileSync(path.join(MEDIA_DIR, video ? 'menu.mp4' : 'menu.jpg')); } catch { return null; }
}
const thumb = () => { try { return fs.readFileSync(path.join(MEDIA_DIR, 'logo-small.jpg')); } catch { return undefined; } };

// Interactive "View Channel" / "Chat Owner" button message — everything (banner
// + bot card + showcase) rides as ONE message with the image/video header.
async function sendButtonMessage(client, m, caption) {
  const { generateWAMessageFromContent } = require('@whiskeysockets/baileys');

  const msg = await generateWAMessageFromContent(m.chat, {
    viewOnceMessage: {
      message: {
        interactiveMessage: {
          header: { title: '😄 SMILEY CYMOR MD', subtitle: brand.motto, hasMediaAttachment: false },
          body: { text: caption },
          footer: { text: `${brand.poweredBy} ⚡ ${brand.short}` },
          nativeFlowMessage: {
            buttons: [
              { name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: '📣 View Channel', url: brand.channel }) },
              { name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: '👑 Chat Owner', url: brand.ownerChat }) },
            ],
          },
        },
      },
    },
  }, { userJid: client.user.id, quoted: m });

  // private-chat buttons need the `biz` additionalNode on real WhatsApp
  await client.relayMessage(m.chat, msg.message, {
    messageId: msg.key.id,
    additionalNodes: m.chat.endsWith('@g.us') ? [] : [{ tag: 'biz', attrs: {}, content: [{ tag: 'interactive', attrs: {}, content: [] }] }],
  });
}

module.exports = [
  {
    command: ['menu', 'help'],
    aliases: ['allmenu', 'commands', 'cmds'],
    description: 'Show the colourful command menu',
    category: 'menu',
    handler: async (client, m, { prefix, mode, menutype, pushname, Rspeed, text }) => {
      const by = collectCommands();
      const cats = sortedCats(by);
      const total = Object.values(by).reduce((s, a) => s + a.length, 0);
      const ctx = { prefix, mode, pushname, Rspeed, total, cats: cats.length };
      const quoted = { quoted: m };

      // ── .menu <category> / .menu all ──
      const want = (text || '').trim().toLowerCase();
      if (want === 'all') return client.sendMessage(m.chat, { text: fullList(by, ctx) }, quoted);
      if (want) {
        const hit = cats.find(c => c === want || theme(c).title.toLowerCase().includes(want));
        if (!hit) {
          const names = cats.map(c => `${theme(c).dot} ${c}`).join('\n');
          return client.sendMessage(m.chat, { text: `❌ No category called *${want}*.\n\n*Categories*:\n${names}\n\nTry: ${prefix}menu downloads` }, quoted);
        }
        return client.sendMessage(m.chat, { text: categoryMenu(hit, by[hit], ctx) }, quoted);
      }

      const head = headerCard(ctx);
      const caption = head + '\n' + showcase(by, ctx);
      const sendText = () => client.sendMessage(m.chat, { text: caption }, quoted);

      try {
        if (menutype === 'button') {
          try {
            await sendButtonMessage(client, m, caption);
          } catch (e) {
            console.error('[menu] button send failed, falling back to image:', e.message);
            const buffer = readMedia(false);
            if (buffer) {
              await client.sendMessage(m.chat, {
                image: buffer, caption,
                contextInfo: { externalAdReply: { showAdAttribution: false, title: '📣 View ' + brand.channelName, body: 'Tap to open the channel', thumbnail: thumb(), sourceUrl: brand.channel, mediaType: 1, renderLargerThumbnail: true } },
              }, quoted);
            } else await sendText();
          }
        } else if (menutype === 'video' || menutype === 'image') {
          const isVideo = menutype === 'video';
          const buffer = readMedia(isVideo);
          if (!buffer) return await sendText();
          const content = isVideo
            ? { video: buffer, mimetype: 'video/mp4', caption, gifPlayback: true }
            : { image: buffer, caption };
          await client.sendMessage(m.chat, content, quoted);
        } else if (menutype === 'link') {
          await client.sendMessage(m.chat, {
            text: caption,
            contextInfo: {
              externalAdReply: {
                showAdAttribution: false,
                title: brand.name,
                body: brand.motto,
                thumbnail: thumb(),
                sourceUrl: brand.channel,
                mediaType: 1,
                renderLargerThumbnail: true,
              },
            },
          }, quoted);
        } else {
          await sendText();
        }
      } catch (err) {
        console.error('[menu] send failed:', err);
        try { await sendText(); } catch (e) { console.error('[menu] text fallback failed:', e); }
      }
    },
  },
];
