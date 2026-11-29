'use strict';

const { tag, target, num, clip } = require('../lib/xhelp');
const { bi } = require('../lib/fonts');
const fs = require('fs');
const path = require('path');

const WARN_FILE = path.join(__dirname, '..', 'data', 'warns.json');
const WARN_MAX = Number(process.env.WARN_LIMIT || 3);
const loadW = () => { try { return JSON.parse(fs.readFileSync(WARN_FILE, 'utf8')); } catch { return {}; } };
const saveW = d => { try { fs.mkdirSync(path.dirname(WARN_FILE), { recursive: true }); fs.writeFileSync(WARN_FILE, JSON.stringify(d)); } catch {} };

const gate = (ctx, m, { admin = true, bot = false } = {}) => {
  if (!m.isGroup) { ctx.reply(ctx.group); return false; }
  if (admin && !ctx.isAdmin) { ctx.reply(ctx.admin); return false; }
  if (bot && !ctx.isBotAdmin) { ctx.reply(ctx.botAdmin); return false; }
  return true;
};

module.exports = [
  {
    command: ['groupinfo'], aliases: ['ginfo'], description: 'Full info card for this group', category: 'group',
    handler: async (client, m, ctx) => {
      if (!gate(ctx, m, { admin: false })) return;
      const g = ctx.groupMetadata || await client.groupMetadata(m.chat);
      const admins = g.participants.filter(p => p.admin).length;
      const cap = `👥 *${bi(g.subject)}*\n\n🆔 ${g.id}\n👤 Members: ${g.participants.length}\n🛡️ Admins: ${admins}\n📅 Created: ${new Date(g.creation * 1000).toDateString()}\n🔒 Edits: ${g.restrict ? 'admins only' : 'everyone'}\n💬 Sending: ${g.announce ? 'admins only' : 'everyone'}\n\n📝 ${clip(g.desc || 'No description', 600)}`;
      let img; try { img = await client.profilePictureUrl(m.chat, 'image'); } catch {}
      if (img) await client.sendMessage(m.chat, { image: { url: img }, caption: cap }, { quoted: m }); else ctx.reply(cap);
    },
  },
  {
    command: ['staff'], aliases: ['listadmin', 'admins'], description: 'List the group admins', category: 'group',
    handler: async (client, m, ctx) => {
      if (!gate(ctx, m, { admin: false })) return;
      const g = ctx.groupMetadata || await client.groupMetadata(m.chat);
      const a = g.participants.filter(p => p.admin);
      await client.sendMessage(m.chat, { text: `🛡️ *${bi('GROUP STAFF')}*\n\n${a.map((p, i) => `${i + 1}. ${p.admin === 'superadmin' ? '👑' : '🛡️'} ${tag(p.id)}`).join('\n')}`, mentions: a.map(p => p.id) }, { quoted: m });
    },
  },
  {
    command: ['tagnotadmin'], aliases: ['tagmembers'], description: 'Tag everyone who is not an admin', category: 'group',
    handler: async (client, m, ctx) => {
      if (!gate(ctx, m)) return;
      const g = ctx.groupMetadata || await client.groupMetadata(m.chat);
      const mem = g.participants.filter(p => !p.admin).map(p => p.id);
      await client.sendMessage(m.chat, { text: `📣 ${ctx.text || 'Attention members!'}\n\n${mem.map(j => tag(j)).join(' ')}`, mentions: mem }, { quoted: m });
    },
  },
  {
    command: ['resetlink'], aliases: ['renewlink'], description: 'Reset the group invite link', category: 'group',
    handler: async (client, m, ctx) => {
      if (!gate(ctx, m, { bot: true })) return;
      const code = await client.groupRevokeInvite(m.chat);
      ctx.reply(`🔗 New link:\nhttps://chat.whatsapp.com/${code}`);
    },
  },
  {
    command: ['setgname'], aliases: ['gname'], description: 'Change the group name', category: 'group',
    handler: async (client, m, ctx) => {
      if (!gate(ctx, m, { bot: true })) return;
      if (!ctx.text) return ctx.reply('Usage: *.setgname New Name*');
      await client.groupUpdateSubject(m.chat, ctx.text.slice(0, 100)); ctx.reply('✅ Group name updated.');
    },
  },
  {
    command: ['setgdesc'], aliases: ['gdesc'], description: 'Change the group description', category: 'group',
    handler: async (client, m, ctx) => {
      if (!gate(ctx, m, { bot: true })) return;
      if (!ctx.text) return ctx.reply('Usage: *.setgdesc new description*');
      await client.groupUpdateDescription(m.chat, ctx.text); ctx.reply('✅ Description updated.');
    },
  },
  {
    command: ['lock'], description: 'Only admins can send messages', category: 'group',
    handler: async (client, m, ctx) => { if (!gate(ctx, m, { bot: true })) return; await client.groupSettingUpdate(m.chat, 'announcement'); ctx.reply('🔒 Group locked — only admins can talk.'); },
  },
  {
    command: ['unlock'], description: 'Let everyone send messages', category: 'group',
    handler: async (client, m, ctx) => { if (!gate(ctx, m, { bot: true })) return; await client.groupSettingUpdate(m.chat, 'not_announcement'); ctx.reply('🔓 Group unlocked — everyone can talk.'); },
  },
  {
    command: ['warn'], description: 'Warn a member (auto-kick at the limit)', category: 'group',
    handler: async (client, m, ctx) => {
      if (!gate(ctx, m)) return;
      const to = target(m, ctx.text);
      if (!to) return ctx.reply('Tag or reply to the member: *.warn @user*');
      const d = loadW(), k = `${m.chat}|${to}`;
      d[k] = (d[k] || 0) + 1; saveW(d);
      if (d[k] >= WARN_MAX) {
        delete d[k]; saveW(d);
        if (!ctx.isBotAdmin) return client.sendMessage(m.chat, { text: `⛔ ${tag(to)} hit ${WARN_MAX} warnings, but I am not admin so I cannot remove them.`, mentions: [to] }, { quoted: m });
        await client.sendMessage(m.chat, { text: `⛔ ${tag(to)} reached ${WARN_MAX}/${WARN_MAX} warnings and is removed.`, mentions: [to] }, { quoted: m });
        return client.groupParticipantsUpdate(m.chat, [to], 'remove');
      }
      client.sendMessage(m.chat, { text: `⚠️ ${tag(to)} warned — *${d[k]}/${WARN_MAX}*`, mentions: [to] }, { quoted: m });
    },
  },
  {
    command: ['warnings'], aliases: ['warns'], description: "Check a member's warnings", category: 'group',
    handler: async (client, m, ctx) => {
      if (!gate(ctx, m, { admin: false })) return;
      const to = target(m, ctx.text) || m.sender, n = loadW()[`${m.chat}|${to}`] || 0;
      client.sendMessage(m.chat, { text: `📋 ${tag(to)} has *${n}/${WARN_MAX}* warnings`, mentions: [to] }, { quoted: m });
    },
  },
  {
    command: ['resetwarn'], description: "Clear a member's warnings", category: 'group',
    handler: async (client, m, ctx) => {
      if (!gate(ctx, m)) return;
      const to = target(m, ctx.text); if (!to) return ctx.reply('Tag or reply to the member: *.resetwarn @user*');
      const d = loadW(); delete d[`${m.chat}|${to}`]; saveW(d);
      client.sendMessage(m.chat, { text: `✅ Warnings cleared for ${tag(to)}`, mentions: [to] }, { quoted: m });
    },
  },
  {
    command: ['invite'], aliases: ['add2'], description: 'Send a group invite to a number', category: 'group',
    handler: async (client, m, ctx) => {
      if (!gate(ctx, m, { bot: true })) return;
      const to = target(m, ctx.text); if (!to) return ctx.reply('Usage: *.invite 2547xxxxxxxx*');
      const code = await client.groupInviteCode(m.chat);
      await client.sendMessage(to, { text: `📩 You have been invited to join our group:\nhttps://chat.whatsapp.com/${code}` });
      ctx.reply(`✅ Invite sent to ${num(to)}`);
    },
  },
  {
    command: ['randompick'], aliases: ['pickone', 'luckyone'], description: 'Pick a random member', category: 'group',
    handler: async (client, m, ctx) => {
      if (!gate(ctx, m, { admin: false })) return;
      const g = ctx.groupMetadata || await client.groupMetadata(m.chat);
      const p = g.participants[Math.floor(Math.random() * g.participants.length)].id;
      client.sendMessage(m.chat, { text: `🎯 The chosen one is ${tag(p)}`, mentions: [p] }, { quoted: m });
    },
  },
];
