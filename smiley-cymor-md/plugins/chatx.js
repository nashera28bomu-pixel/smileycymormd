'use strict';

const { target, num, clip } = require('../lib/xhelp');
const { bi } = require('../lib/fonts');

const own = fn => async (client, m, c) => { if (!c.Owner) return c.reply(c.NotOwner); return fn(client, m, c); };

const privacy = (name, desc, setter, values) => ({
  command: [name], description: desc, category: 'chats',
  handler: own(async (client, m, { text, reply }) => {
    const v = String(text || '').trim().toLowerCase();
    if (!values.includes(v)) return reply(`Usage: *.${name} ${values.join(' | ')}*`);
    await client[setter](v); reply(`✅ ${desc.replace(/^Set /, '')} → *${v}*`);
  }),
});

module.exports = [
  {
    command: ['jid'], aliases: ['getjid'], description: 'Get the JID of this chat or a replied user', category: 'chats',
    handler: own(async (client, m, { reply }) => reply(`🆔 ${m.quoted ? m.quoted.sender : m.chat}`)),
  },
  {
    command: ['whois'], description: 'Profile info for a number (.whois 2547…)', category: 'chats',
    handler: own(async (client, m, { text, reply }) => {
      const to = target(m, text); if (!to) return reply('Usage: *.whois @user* or *.whois 2547xxxxxxxx*');
      const ex = await client.onWhatsApp(to).catch(() => []);
      let status = {}; try { status = (await client.fetchStatus(to))[0] || {}; } catch {}
      let pp; try { pp = await client.profilePictureUrl(to, 'image'); } catch {}
      const cap = `🔎 *${bi('WHOIS')}*\n\n📱 +${num(to)}\n${ex[0] && ex[0].exists ? '✅ On WhatsApp' : '❌ Not on WhatsApp'}\n📝 ${clip(status.status && status.status.status || status.status || 'No bio', 300)}`;
      if (pp) await client.sendMessage(m.chat, { image: { url: pp }, caption: cap }, { quoted: m }); else reply(cap);
    }),
  },
  {
    command: ['nowa'], aliases: ['checknumber'], description: 'Check which numbers are on WhatsApp (.nowa 2547…)', category: 'chats',
    handler: own(async (client, m, { text, reply }) => {
      const nums = String(text || '').split(/[\s,]+/).map(x => x.replace(/\D/g, '')).filter(x => x.length >= 7).slice(0, 15);
      if (!nums.length) return reply('Usage: *.nowa 254700000000 254711111111*');
      const r = await client.onWhatsApp(...nums.map(n => n + '@s.whatsapp.net'));
      reply(nums.map(n => `${(r.find(x => x.jid.startsWith(n)) || {}).exists ? '✅' : '❌'} ${n}`).join('\n'));
    }),
  },
  {
    command: ['listgc'], aliases: ['mygroups'], description: 'List the groups the bot is in', category: 'chats',
    handler: own(async (client, m, { reply }) => {
      const g = Object.values(await client.groupFetchAllParticipating());
      reply(`👥 *${bi('GROUPS')}* (${g.length})\n\n${g.slice(0, 60).map((x, i) => `${i + 1}. ${x.subject} — ${x.participants.length}`).join('\n')}`);
    }),
  },
  {
    command: ['archive'], description: 'Archive this chat', category: 'chats',
    handler: own(async (client, m, { reply }) => { await client.chatModify({ archive: true, lastMessages: [{ key: m.key, messageTimestamp: m.messageTimestamp }] }, m.chat); reply('📦 Chat archived.'); }),
  },
  {
    command: ['unarchive'], description: 'Unarchive this chat', category: 'chats',
    handler: own(async (client, m, { reply }) => { await client.chatModify({ archive: false, lastMessages: [{ key: m.key, messageTimestamp: m.messageTimestamp }] }, m.chat); reply('📤 Chat unarchived.'); }),
  },
  {
    command: ['pinchat'], description: 'Pin this chat', category: 'chats',
    handler: own(async (client, m, { reply }) => { await client.chatModify({ pin: true }, m.chat); reply('📌 Chat pinned.'); }),
  },
  {
    command: ['unpinchat'], description: 'Unpin this chat', category: 'chats',
    handler: own(async (client, m, { reply }) => { await client.chatModify({ pin: false }, m.chat); reply('📍 Chat unpinned.'); }),
  },
  {
    command: ['mutechat'], description: 'Mute this chat for 8 hours', category: 'chats',
    handler: own(async (client, m, { reply }) => { await client.chatModify({ mute: 8 * 60 * 60 * 1000 }, m.chat); reply('🔕 Muted for 8 hours.'); }),
  },
  {
    command: ['unmutechat'], description: 'Unmute this chat', category: 'chats',
    handler: own(async (client, m, { reply }) => { await client.chatModify({ mute: null }, m.chat); reply('🔔 Unmuted.'); }),
  },
  {
    command: ['getprivacy'], aliases: ['privacy'], description: 'Show the bot account privacy settings', category: 'chats',
    handler: own(async (client, m, { reply }) => {
      const p = await client.fetchPrivacySettings(true);
      reply(`🔐 *${bi('PRIVACY')}*\n\n${Object.entries(p).map(([k, v]) => `• ${k}: ${v}`).join('\n')}`);
    }),
  },
  privacy('lastseen', 'Set last seen visibility', 'updateLastSeenPrivacy', ['all', 'contacts', 'contact_blacklist', 'none']),
  privacy('ppprivacy', 'Set profile photo visibility', 'updateProfilePicturePrivacy', ['all', 'contacts', 'contact_blacklist', 'none']),
  privacy('statusprivacy', 'Set status visibility', 'updateStatusPrivacy', ['all', 'contacts', 'contact_blacklist', 'none']),
  privacy('readreceipts', 'Set read receipts', 'updateReadReceiptsPrivacy', ['all', 'none']),
  privacy('groupadd', 'Set who can add the bot to groups', 'updateGroupsAddPrivacy', ['all', 'contacts', 'contact_blacklist']),
  {
    command: ['vcard'], aliases: ['contactcard'], description: 'Send a contact card (.vcard 2547… Name)', category: 'chats',
    handler: own(async (client, m, { text, reply }) => {
      const [n, ...nm] = String(text || '').trim().split(/\s+/); const digits = (n || '').replace(/\D/g, '');
      if (digits.length < 7) return reply('Usage: *.vcard 254700000000 John Doe*');
      const name = nm.join(' ') || digits;
      await client.sendMessage(m.chat, { contacts: { displayName: name, contacts: [{ vcard: `BEGIN:VCARD\nVERSION:3.0\nFN:${name}\nTEL;type=CELL;waid=${digits}:+${digits}\nEND:VCARD` }] } }, { quoted: m });
    }),
  },
  {
    command: ['location'], aliases: ['sendloc'], description: 'Send a map pin (.location lat,lng Name)', category: 'chats',
    handler: own(async (client, m, { text, reply }) => {
      const mm = String(text || '').match(/(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)\s*(.*)/);
      if (!mm) return reply('Usage: *.location -1.2921,36.8219 Nairobi*');
      await client.sendMessage(m.chat, { location: { degreesLatitude: +mm[1], degreesLongitude: +mm[2], name: mm[3] || 'Pinned location' } }, { quoted: m });
    }),
  },
];
