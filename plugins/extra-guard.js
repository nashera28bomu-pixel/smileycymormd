'use strict';
/**
 * SMILEY CYMOR MD — extra group guards & bot switches.
 *  .antispam  .antisticker  .setwelcome  .setgoodbye  .welcome  .goodbye
 *  .ban  .unban  .banlist  .autoreact  .tagadmins  .song  .tr  .checkid  .hi
 * Enforcement runs through lib/features.js hooks; switches are saved in lib/gstore.js.
 */
const features = require('../lib/features');
const gstore = require('../lib/gstore');
const { get, target, tag, num, pick } = require('../lib/xhelp');
const brand = require('../brand');

const isOn = v => v === 'on';
const ONOFF = (a) => (['on', 'enable', '1'].includes(a) ? 'on' : ['off', 'disable', '0'].includes(a) ? 'off' : null);
const key = (name, chat) => `${name}:${chat}`;

// ── generic per-group on/off command ─────────────────────────────────────────
const groupSwitch = (cmd, desc, label) => ({
  command: [cmd], description: desc, category: 'group',
  handler: async (client, m, { text, isAdmin, Owner, prefix, admin, group }) => {
    if (!m.isGroup) return m.reply(group);
    if (!isAdmin && !Owner) return m.reply(admin);
    const a = ONOFF((text || '').trim().toLowerCase());
    const cur = gstore.get(key(cmd, m.chat), 'off');
    if (!a) return m.reply(`🛡️ *${label}* is *${cur.toUpperCase()}*\nUse: ${prefix}${cmd} on | off`);
    gstore.set(key(cmd, m.chat), a);
    m.reply(`✅ *${label}* is now *${a.toUpperCase()}*`);
  },
});

// ── hook: anti-spam / anti-sticker / banned users ────────────────────────────
const bursts = new Map();   // chat:user -> [timestamps]
features.onMessage('extra-guard', async (client, m, ctx) => {
  const { sender, Owner, isAdmin, isBotAdmin, itsMe } = ctx;
  if (itsMe || !sender) return;

  // banned users are ignored completely (owner can never be banned)
  if (!Owner && (gstore.get('banned', []) || []).includes(sender)) return 'stop';

  if (!m.isGroup || Owner || isAdmin) return;

  if (isOn(gstore.get(key('antispam', m.chat), 'off'))) {
    const k = `${m.chat}:${sender}`, now = Date.now();
    const arr = (bursts.get(k) || []).filter(t => now - t < 7000);
    arr.push(now); bursts.set(k, arr);
    if (arr.length >= 7) {
      bursts.delete(k);
      await client.sendMessage(m.chat, { text: `🚫 ${tag(sender)} stop spamming!${isBotAdmin ? ' Removed.' : ''}`, mentions: [sender] });
      if (isBotAdmin) await client.groupParticipantsUpdate(m.chat, [sender], 'remove').catch(() => {});
    }
  }

  if (m.mtype === 'stickerMessage' && isOn(gstore.get(key('antisticker', m.chat), 'off')) && isBotAdmin) {
    await client.sendMessage(m.chat, { delete: m.key }).catch(() => {});
  }
});

features.onMessage('extra-autoreact', async (client, m, ctx) => {
  if (!isOn(gstore.get('autoreact', 'off')) || ctx.itsMe || ctx.cmd || !ctx.body || m.chat === 'status@broadcast') return;
  const emojis = ['😂', '❤️', '🔥', '👍', '😍', '🤩', '💯', '👏', '😎', '🥰'];
  await client.sendMessage(m.chat, { react: { text: pick(emojis), key: m.key } }).catch(() => {});
});

// ── hook: custom welcome / goodbye ───────────────────────────────────────────
const fill = (tpl, jid, meta) => tpl.replace(/@user/gi, '@' + num(jid)).replace(/@group/gi, meta.subject || 'the group').replace(/@count/gi, String(meta.participants?.length || ''));
features.onGroupUpdate('extra-welcome', async (client, update, meta) => {
  if (!['add', 'remove'].includes(update.action)) return;
  // the core already posts a simple welcome when global "welcomegoodbye" is ON — don't double up
  let globalOn = false;
  try { globalOn = (await require('../database/fetchSettings')()).welcomegoodbye === 'on'; } catch {}
  if (globalOn) return;
  const joining = update.action === 'add';
  const on = isOn(gstore.get(key(joining ? 'welcome' : 'goodbye', update.id), 'off'));
  if (!on) return;
  const tpl = gstore.get(key(joining ? 'welcometext' : 'goodbyetext', update.id),
    joining ? 'Welcome @user to *@group* 🎉\nYou are member #@count. Read the rules and enjoy!' : 'Goodbye @user 👋 we will miss you.');
  for (const jid of update.participants) {
    let pp = null;
    try { pp = await client.profilePictureUrl(jid, 'image'); } catch {}
    const text = fill(tpl, jid, meta) + `\n\n_${brand.name}_`;
    await client.sendMessage(update.id, pp ? { image: { url: pp }, caption: text, mentions: [jid] } : { text, mentions: [jid] }).catch(() => {});
  }
});

const textSetter = (cmd, storeKey, desc, example) => ({
  command: [cmd], description: desc, category: 'group',
  handler: async (client, m, { text, isAdmin, Owner, admin, group }) => {
    if (!m.isGroup) return m.reply(group);
    if (!isAdmin && !Owner) return m.reply(admin);
    if (!text) return m.reply(`Usage: *.${cmd} ${example}*\nPlaceholders: @user @group @count`);
    gstore.set(key(storeKey, m.chat), text.slice(0, 600));
    m.reply(`✅ Saved. Turn it on with *.${cmd.replace('set', '')} on*`);
  },
});

module.exports = [
  groupSwitch('antispam', 'Remove members who flood the chat (on/off)', 'Anti-Spam'),
  groupSwitch('antisticker', 'Delete stickers from non-admins (on/off)', 'Anti-Sticker'),
  groupSwitch('welcome', 'Welcome new members with a custom message (on/off)', 'Welcome'),
  groupSwitch('goodbye', 'Say goodbye when someone leaves (on/off)', 'Goodbye'),
  textSetter('setwelcome', 'welcometext', 'Set the welcome text', 'Welcome @user to @group!'),
  textSetter('setgoodbye', 'goodbyetext', 'Set the goodbye text', 'Bye @user 👋'),
  {
    command: ['ban'], description: 'Make the bot ignore a user (owner only)', category: 'owner',
    handler: async (client, m, { text, Owner, NotOwner }) => {
      if (!Owner) return m.reply(NotOwner);
      const to = target(m, text);
      if (!to) return m.reply('Reply to / mention / type the number of the user to ban.');
      const list = gstore.get('banned', []) || [];
      if (!list.includes(to)) list.push(to);
      gstore.set('banned', list);
      client.sendMessage(m.chat, { text: `⛔ ${tag(to)} is now banned from using the bot.`, mentions: [to] }, { quoted: m });
    },
  },
  {
    command: ['unban'], description: 'Let a banned user use the bot again (owner only)', category: 'owner',
    handler: async (client, m, { text, Owner, NotOwner }) => {
      if (!Owner) return m.reply(NotOwner);
      const to = target(m, text);
      if (!to) return m.reply('Reply to / mention / type the number of the user to unban.');
      gstore.set('banned', (gstore.get('banned', []) || []).filter(j => j !== to));
      client.sendMessage(m.chat, { text: `✅ ${tag(to)} can use the bot again.`, mentions: [to] }, { quoted: m });
    },
  },
  {
    command: ['banlist'], description: 'Show banned users (owner only)', category: 'owner',
    handler: async (client, m, { Owner, NotOwner }) => {
      if (!Owner) return m.reply(NotOwner);
      const list = gstore.get('banned', []) || [];
      if (!list.length) return m.reply('✅ Nobody is banned.');
      client.sendMessage(m.chat, { text: `⛔ *Banned users* (${list.length})\n\n${list.map((j, i) => `${i + 1}. ${tag(j)}`).join('\n')}`, mentions: list }, { quoted: m });
    },
  },
  {
    command: ['autoreact'], description: 'React to every chat message with a random emoji (owner, on/off)', category: 'settings',
    handler: async (client, m, { text, Owner, NotOwner, prefix }) => {
      if (!Owner) return m.reply(NotOwner);
      const a = ONOFF((text || '').trim().toLowerCase());
      if (!a) return m.reply(`Auto-react is *${gstore.get('autoreact', 'off').toUpperCase()}*. Use ${prefix}autoreact on | off`);
      gstore.set('autoreact', a);
      m.reply(`✅ Auto-react is now *${a.toUpperCase()}*`);
    },
  },
  {
    command: ['tagadmins'], aliases: ['calladmins'], description: 'Mention all group admins', category: 'group',
    handler: async (client, m, { text, groupMetadata, group }) => {
      if (!m.isGroup) return m.reply(group);
      const admins = (groupMetadata?.participants || []).filter(p => p.admin).map(p => p.pn || p.id);
      if (!admins.length) return m.reply('No admins found.');
      client.sendMessage(m.chat, { text: `🛡️ *Admins*${text ? `\n📢 ${text}` : ''}\n\n${admins.map(j => '• ' + tag(j)).join('\n')}`, mentions: admins }, { quoted: m });
    },
  },
  {
    command: ['song'], aliases: ['aisong'], description: 'Download a song (same as .play)', category: 'downloads',
    handler: async (client, m, ctx) => {
      const play = require('../lib/handler').resolve('play');
      if (!play) throw new Error('play command not loaded');
      return play.handler(client, m, ctx);
    },
  },
  {
    command: ['tr'], aliases: ['translate2'], description: 'Translate text: .tr sw hello  (reply works too)', category: 'utility',
    handler: async (client, m, { text, prefix }) => {
      const parts = (text || '').trim().split(/\s+/);
      const lang = parts.shift();
      const body = parts.join(' ') || m.quoted?.text;
      if (!lang || !body) return m.reply(`Usage: *${prefix}tr <lang code> <text>*\nExample: ${prefix}tr sw good morning`);
      const d = await get(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(body)}&langpair=${encodeURIComponent('auto|' + lang)}`).catch(async () =>
        get(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(body)}&langpair=${encodeURIComponent('en|' + lang)}`));
      const out = d?.responseData?.translatedText;
      if (!out) throw new Error('translation service gave no answer');
      m.reply(`🌍 *${lang.toUpperCase()}*\n\n${out}`);
    },
  },
  {
    command: ['checkid'], aliases: ['chatid'], description: 'Show the JID of this chat / replied user', category: 'utility',
    handler: async (client, m) => {
      const lines = [`💬 Chat: \`${m.chat}\``, `👤 You: \`${m.sender}\``];
      if (m.quoted?.sender) lines.push(`↩️ Replied user: \`${m.quoted.sender}\``);
      m.reply(lines.join('\n'));
    },
  },
  {
    command: ['hi'], aliases: ['hello', 'hey'], description: 'Say hi to the bot', category: 'fun',
    handler: async (client, m, { pushname, prefix }) => m.reply(`${pick(['Hey', 'Hello', 'Hi', 'Hola'])} *${pushname}* 👋😄\nI am *${brand.name}*. Type *${prefix}menu* to see what I can do.`),
  },
];
