'use strict';

const { get, pick, rand, tag, target, clip } = require('../lib/xhelp');
const { bi, sc } = require('../lib/fonts');

const COMPLIMENTS = ['You light up every chat you join ✨', 'Your energy is unmatched 🔥', 'You are the main character and the plot twist 🎬', 'Smart, funny and kind — rare combo 💎', 'You make hard things look easy 💪', 'Your vibe could fix a Monday 🌈', 'You have a heart of gold and Wi-Fi-level strength 📶', 'You’re proof that good people exist 🌍', 'Your smile should come with a warning: contagious 😄', 'You are on a roll — keep shining ⭐'];
const FLIRTS = ['Are you Wi-Fi? Because I’m feeling a strong connection 📶', 'Do you have a map? I keep getting lost in your eyes 🗺️', 'Is your name Google? Because you have everything I’m searching for 🔍', 'Are you a charger? Because I’m dead without you 🔋', 'Do you believe in love at first text? Or should I message again? 💌', 'If you were a fruit you’d be a fine-apple 🍍', 'Are you made of copper and tellurium? Because you’re Cu-Te 🧪', 'Is it hot in here or is it just you? 🔥'];
const ROASTS = ['You’re the reason the “seen” feature exists 👀', 'You bring everyone so much joy… when you leave 😌', 'Your WiFi password is probably “password”. Be honest 😂', 'You have the confidence of a 5-star review with zero ratings ⭐', 'If laziness was a sport you’d send a substitute 🛌', 'You’re like a cloud — when you disappear it’s a beautiful day ☀️', 'Your jokes are like dial-up internet: slow and nobody asked ☎️'];

const upside = { a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ᴉ', j: 'ɾ', k: 'ʞ', l: 'l', m: 'ɯ', n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ', s: 's', t: 'ʇ', u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z', '?': '¿', '!': '¡', '.': '˙', ',': '\'', '\'': ',' };

const withTarget = (m, text, make) => async (client) => {
  const to = target(m, text);
  const mentions = to ? [to] : [];
  await client.sendMessage(m.chat, { text: make(to), mentions }, { quoted: m });
};

module.exports = [
  { command: ['compliment'], description: 'Send a compliment (tag someone)', category: 'fun', handler: async (c, m, { text }) => withTarget(m, text, to => `💖 ${to ? tag(to) : tag(m.sender)}\n\n${pick(COMPLIMENTS)}`)(c) },
  { command: ['flirt'], aliases: ['pickup'], description: 'Drop a pickup line', category: 'fun', handler: async (c, m, { text }) => withTarget(m, text, to => `😏 ${to ? tag(to) + '\n\n' : ''}${pick(FLIRTS)}`)(c) },
  { command: ['roast'], description: 'Playfully roast someone', category: 'fun', handler: async (c, m, { text }) => withTarget(m, text, to => `🔥 ${to ? tag(to) : tag(m.sender)}\n\n${pick(ROASTS)}`)(c) },
  {
    command: ['ship'], aliases: ['match'], description: 'Love-compatibility meter between two people', category: 'fun',
    handler: async (client, m, { text, participants }) => {
      const a = m.mentionedJid && m.mentionedJid[0] ? m.mentionedJid[0] : m.sender;
      const b = m.mentionedJid && m.mentionedJid[1] ? m.mentionedJid[1] : (m.mentionedJid && m.mentionedJid[0] ? m.sender : (participants && participants.length ? pick(participants) : null));
      if (!b || a === b) return m.reply('Tag someone: *.ship @user*');
      const seed = [a, b].map(x => String(x).replace(/\D/g, '')).sort().join('');
      let h = 0; for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) % 101;
      const bar = '█'.repeat(Math.round(h / 10)) + '░'.repeat(10 - Math.round(h / 10));
      const msg = h > 85 ? 'Soulmates 💞' : h > 60 ? 'Strong spark 🔥' : h > 35 ? 'Could work 🙂' : 'Just friends 😅';
      client.sendMessage(m.chat, { text: `💘 *${bi('LOVE METER')}*\n\n${tag(a)} ❤️ ${tag(b)}\n\n${bar} *${h}%*\n${msg}`, mentions: [a, b] }, { quoted: m });
    },
  },
  {
    command: ['rate'], aliases: ['meter'], description: 'Rate anything out of 100 (.rate my cooking)', category: 'fun',
    handler: async (client, m, { text }) => {
      if (!text) return m.reply('Usage: *.rate my singing*');
      const p = rand(1, 100);
      m.reply(`📊 *${clip(text, 80)}*\n\n${'▰'.repeat(Math.round(p / 10))}${'▱'.repeat(10 - Math.round(p / 10))} *${p}%*`);
    },
  },
  {
    command: ['simp'], description: 'Simp-o-meter', category: 'fun',
    handler: async (client, m, { text }) => { const to = target(m, text) || m.sender; client.sendMessage(m.chat, { text: `🥺 ${tag(to)} is *${rand(1, 100)}%* simp today`, mentions: [to] }, { quoted: m }); },
  },
  { command: ['mock'], description: 'sPoNgEbOb mOcKiNg tExT', category: 'fun', handler: async (c, m, { text }) => { const t = text || (m.quoted && (m.quoted.text || m.quoted.body)); if (!t) return m.reply('Give me text: *.mock hello there*'); m.reply([...t].map((ch, i) => (i % 2 ? ch.toUpperCase() : ch.toLowerCase())).join('')); } },
  { command: ['clap'], description: 'Put 👏 between 👏 words', category: 'fun', handler: async (c, m, { text }) => { if (!text) return m.reply('Give me text: *.clap well done*'); m.reply('👏 ' + text.trim().split(/\s+/).join(' 👏 ') + ' 👏'); } },
  { command: ['reverse'], description: 'Reverse your text', category: 'fun', handler: async (c, m, { text }) => { if (!text) return m.reply('Give me text: *.reverse hello*'); m.reply([...text].reverse().join('')); } },
  { command: ['fliptext'], aliases: ['upside'], description: 'ʇxǝʇ uʍop ǝpısdn', category: 'fun', handler: async (c, m, { text }) => { if (!text) return m.reply('Give me text: *.fliptext hello*'); m.reply([...text.toLowerCase()].reverse().map(ch => upside[ch] || ch).join('')); } },
  {
    command: ['dadjoke'], description: 'A fresh dad joke', category: 'fun',
    handler: async (client, m) => { const d = await get('https://icanhazdadjoke.com/', { headers: { Accept: 'application/json', 'User-Agent': 'SmileyCymorMD' } }); m.reply(`😂 ${d.joke}`); },
  },
  {
    command: ['catfact'], description: 'Random cat fact', category: 'fun',
    handler: async (client, m) => { const d = await get('https://catfact.ninja/fact'); m.reply(`🐱 ${d.fact}`); },
  },
  {
    command: ['dogfact'], description: 'Random dog fact', category: 'fun',
    handler: async (client, m) => { const d = await get('https://dogapi.dog/api/v2/facts'); m.reply(`🐶 ${d.data[0].attributes.body}`); },
  },
  {
    command: ['catpic'], aliases: ['kitty'], description: 'Random cat picture', category: 'fun',
    handler: async (client, m) => { const d = await get('https://api.thecatapi.com/v1/images/search'); await client.sendMessage(m.chat, { image: { url: d[0].url }, caption: '🐱 meow!' }, { quoted: m }); },
  },
  {
    command: ['dogpic'], aliases: ['puppy'], description: 'Random dog picture', category: 'fun',
    handler: async (client, m) => { const d = await get('https://dog.ceo/api/breeds/image/random'); await client.sendMessage(m.chat, { image: { url: d.message }, caption: '🐶 woof!' }, { quoted: m }); },
  },
  {
    command: ['foxpic'], aliases: ['fox'], description: 'Random fox picture', category: 'fun',
    handler: async (client, m) => { const d = await get('https://randomfox.ca/floof/'); await client.sendMessage(m.chat, { image: { url: d.image }, caption: '🦊' }, { quoted: m }); },
  },
  {
    command: ['meme'], description: 'Random meme from Reddit', category: 'fun',
    handler: async (client, m) => { const d = await get('https://meme-api.com/gimme'); if (!d || !d.url) return m.reply('No meme right now, try again.'); await client.sendMessage(m.chat, { image: { url: d.url }, caption: `😂 *${d.title}*\n${sc('r/' + d.subreddit)}` }, { quoted: m }); },
  },
];
