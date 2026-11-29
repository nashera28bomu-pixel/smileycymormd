'use strict';

const wallet = require('../lib/wallet');
const { pick, rand, fmt, tag, target } = require('../lib/xhelp');
const { bi } = require('../lib/fonts');

const DAY = 24 * 60 * 60 * 1000;
const cool = (u, field, ms) => { const left = (u[field] || 0) + ms - Date.now(); return left > 0 ? left : 0; };
const fmtMs = ms => { const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), s = Math.floor((ms % 60000) / 1000); return `${h}h ${m}m ${s}s`; };

module.exports = [
  {
    command: ['wallet', 'bal', 'balance', 'cash'], description: 'Check your coin balance', category: 'economy',
    handler: async (client, m, { text }) => {
      const to = target(m, text) || m.sender;
      const u = wallet.user(to);
      client.sendMessage(m.chat, { text: `💰 *${bi('WALLET')}* — ${tag(to)}\n\n💵 Cash: ${fmt(u.wallet)}\n🏦 Bank: ${fmt(u.bank)}\n💎 Net worth: ${fmt(u.wallet + u.bank)}`, mentions: [to] }, { quoted: m });
    },
  },
  {
    command: ['daily'], description: 'Claim your daily coins', category: 'economy',
    handler: async (client, m) => {
      const u = wallet.user(m.sender);
      const left = cool(u, 'daily', DAY);
      if (left) return m.reply(`⏳ Daily already claimed. Come back in ${fmtMs(left)}.`);
      const amt = rand(80, 200);
      u.wallet += amt; u.daily = Date.now(); wallet.markDirty();
      m.reply(`🎁 Daily reward claimed: *+${amt}* coins!\n💰 Balance: ${fmt(u.wallet)}`);
    },
  },
  {
    command: ['weekly'], description: 'Claim your weekly coins', category: 'economy',
    handler: async (client, m) => {
      const u = wallet.user(m.sender);
      const left = cool(u, 'weekly', DAY * 7);
      if (left) return m.reply(`⏳ Weekly already claimed. Come back in ${fmtMs(left)}.`);
      const amt = rand(400, 900);
      u.wallet += amt; u.weekly = Date.now(); wallet.markDirty();
      m.reply(`🎁 Weekly reward claimed: *+${amt}* coins!\n💰 Balance: ${fmt(u.wallet)}`);
    },
  },
  {
    command: ['work'], description: 'Work a quick job for coins', category: 'economy',
    handler: async (client, m) => {
      const u = wallet.user(m.sender);
      const left = cool(u, 'work', 60 * 60 * 1000);
      if (left) return m.reply(`⏳ You're tired. Rest for ${fmtMs(left)} before working again.`);
      const jobs = ['delivered pizzas 🍕', 'fixed some code 💻', 'walked dogs 🐕', 'washed cars 🚗', 'played music on the street 🎸', 'tutored a kid 📚'];
      const amt = rand(30, 120);
      u.wallet += amt; u.work = Date.now(); wallet.markDirty();
      m.reply(`💼 You ${pick(jobs)} and earned *${amt}* coins!\n💰 Balance: ${fmt(u.wallet)}`);
    },
  },
  {
    command: ['deposit', 'dep'], description: 'Move coins from wallet to bank', category: 'economy',
    handler: async (client, m, { text }) => {
      const u = wallet.user(m.sender);
      const amt = String(text || '').trim().toLowerCase() === 'all' ? u.wallet : parseInt(text);
      if (!amt || amt <= 0) return m.reply('Usage: *.deposit 100* or *.deposit all*');
      if (amt > u.wallet) return m.reply('You do not have that much in your wallet.');
      u.wallet -= amt; u.bank += amt; wallet.markDirty();
      m.reply(`🏦 Deposited *${fmt(amt)}*. Bank: ${fmt(u.bank)} · Wallet: ${fmt(u.wallet)}`);
    },
  },
  {
    command: ['withdraw', 'wd'], description: 'Move coins from bank to wallet', category: 'economy',
    handler: async (client, m, { text }) => {
      const u = wallet.user(m.sender);
      const amt = String(text || '').trim().toLowerCase() === 'all' ? u.bank : parseInt(text);
      if (!amt || amt <= 0) return m.reply('Usage: *.withdraw 100* or *.withdraw all*');
      if (amt > u.bank) return m.reply('You do not have that much in your bank.');
      u.bank -= amt; u.wallet += amt; wallet.markDirty();
      m.reply(`💵 Withdrew *${fmt(amt)}*. Bank: ${fmt(u.bank)} · Wallet: ${fmt(u.wallet)}`);
    },
  },
  {
    command: ['bank'], description: 'Check your bank balance', category: 'economy',
    handler: async (client, m) => { const u = wallet.user(m.sender); m.reply(`🏦 Bank balance: *${fmt(u.bank)}* coins`); },
  },
  {
    command: ['give', 'pay', 'sendcoins'], description: 'Send coins to someone', category: 'economy',
    handler: async (client, m, { text }) => {
      const to = target(m, text);
      const amt = parseInt(String(text || '').replace(/\D+/g, ' ').trim().split(' ').pop());
      if (!to || to === m.sender) return m.reply('Usage: *.give @user 100*');
      if (!amt || amt <= 0) return m.reply('Specify a valid amount: *.give @user 100*');
      const u = wallet.user(m.sender);
      if (u.wallet < amt) return m.reply('Insufficient wallet balance.');
      u.wallet -= amt; wallet.user(to).wallet += amt; wallet.markDirty();
      client.sendMessage(m.chat, { text: `💸 ${tag(m.sender)} sent *${fmt(amt)}* coins to ${tag(to)}`, mentions: [m.sender, to] }, { quoted: m });
    },
  },
  {
    command: ['gamble', 'bet'], description: 'Gamble your coins (50/50)', category: 'economy',
    handler: async (client, m, { text }) => {
      const u = wallet.user(m.sender);
      const amt = String(text || '').trim().toLowerCase() === 'all' ? u.wallet : parseInt(text);
      if (!amt || amt <= 0) return m.reply('Usage: *.gamble 100* or *.gamble all*');
      if (amt > u.wallet) return m.reply('You do not have that much.');
      const win = Math.random() < 0.48;
      u.wallet += win ? amt : -amt; wallet.markDirty();
      m.reply(`${win ? '🎉' : '💥'} You ${win ? 'won' : 'lost'} *${fmt(amt)}* coins!\n💰 Balance: ${fmt(u.wallet)}`);
    },
  },
  {
    command: ['rob'], description: 'Attempt to rob another user', category: 'economy',
    handler: async (client, m, { text }) => {
      const to = target(m, text);
      if (!to || to === m.sender) return m.reply('Usage: *.rob @user*');
      const me = wallet.user(m.sender), left = cool(me, 'rob', 2 * 60 * 60 * 1000);
      if (left) return m.reply(`⏳ Lay low for ${fmtMs(left)} before robbing again.`);
      const victim = wallet.user(to);
      me.rob = Date.now(); wallet.markDirty();
      if (victim.wallet < 50) return m.reply('They have nothing worth stealing 😂');
      const success = Math.random() < 0.45;
      if (success) {
        const amt = Math.floor(victim.wallet * (0.1 + Math.random() * 0.2));
        victim.wallet -= amt; me.wallet += amt; wallet.markDirty();
        client.sendMessage(m.chat, { text: `🦹 ${tag(m.sender)} robbed ${tag(to)} and got away with *${fmt(amt)}* coins!`, mentions: [m.sender, to] }, { quoted: m });
      } else {
        const fine = Math.floor(me.wallet * 0.15);
        me.wallet = Math.max(0, me.wallet - fine); wallet.markDirty();
        client.sendMessage(m.chat, { text: `🚨 ${tag(m.sender)} got caught robbing ${tag(to)} and paid a *${fmt(fine)}* coin fine!`, mentions: [m.sender, to] }, { quoted: m });
      }
    },
  },
  {
    command: ['richest', 'lb', 'leaderboard'], description: 'Top 10 richest users', category: 'economy',
    handler: async (client, m) => {
      const db = wallet.all();
      const top = Object.entries(db).map(([jid, u]) => ({ jid, total: u.wallet + u.bank })).sort((a, b) => b.total - a.total).slice(0, 10);
      if (!top.length) return m.reply('No one has coins yet — try *.daily* or *.work*!');
      const mentions = top.map(t => t.jid);
      client.sendMessage(m.chat, { text: `🏆 *${bi('RICHEST USERS')}*\n\n${top.map((t, i) => `${i + 1}. ${tag(t.jid)} — ${t.total.toLocaleString()} coins`).join('\n')}`, mentions }, { quoted: m });
    },
  },
];
