'use strict';

const { get, gifToMp4, clip } = require('../lib/xhelp');
const { bi, sc } = require('../lib/fonts');

const pic = (cmd, desc, endpoint) => ({
  command: [cmd], description: desc, category: 'anime',
  handler: async (client, m) => {
    const d = await get(`https://api.waifu.pics/sfw/${endpoint}`);
    await client.sendMessage(m.chat, { image: { url: d.url }, caption: `🎴 ${sc('smiley cymor md')}` }, { quoted: m });
  },
});

const gif = (cmd, desc, endpoint, selfNote) => ({
  command: [cmd], description: desc, category: 'anime',
  handler: async (client, m, { text, pushname }) => {
    const d = await get(`https://api.waifu.pics/sfw/${endpoint}`);
    const buf = await gifToMp4(d.url);
    const who = text ? `@${text.replace(/[@+]/g, '')}` : '';
    await client.sendMessage(m.chat, { video: buf, gifPlayback: true, caption: `${desc} ${who ? 'to ' + who : ''} ${selfNote || ''}`.trim() }, { quoted: m });
  },
});

module.exports = [
  pic('waifu', 'Random waifu picture', 'waifu'),
  pic('neko', 'Random neko picture', 'neko'),
  pic('megumin', 'Random Megumin picture', 'megumin'),
  pic('shinobu', 'Random Shinobu picture', 'shinobu'),
  pic('awoo', 'Random awoo picture', 'awoo'),
  gif('hug', 'Sends a hug 🤗', 'hug'),
  gif('kiss', 'Sends a kiss 😘', 'kiss'),
  gif('pat', 'Pats someone 🫳', 'pat'),
  gif('cuddle', 'Cuddles someone 🥰', 'cuddle'),
  gif('cry', 'Cries 😢', 'cry'),
  gif('slap', 'Slaps someone 👋', 'slap'),
  gif('bonk', 'Bonks someone 🔨', 'bonk'),
  gif('bite', 'Bites someone 😬', 'bite'),
  gif('poke', 'Pokes someone 👉', 'poke'),
  gif('wave', 'Waves hello 👋', 'wave'),
  gif('highfive', 'High-fives someone 🙌', 'highfive'),
  gif('blush', 'Blushes 😳', 'blush'),
  gif('wink', 'Winks 😉', 'wink'),
  gif('dance', 'Dances 💃', 'dance'),
  gif('smile', 'Smiles 😊', 'smile'),
  gif('happy', 'Looks happy 😄', 'happy'),
  gif('lick', 'Licks someone 👅', 'lick'),
  gif('yeet', 'Yeets someone 🚀', 'yeet'),
  gif('bully', 'Bullies someone playfully 😏', 'bully'),
  gif('handhold', 'Holds hands 🥹', 'handhold'),
  {
    command: ['animequote', 'aq'], description: 'Random anime quote', category: 'anime',
    handler: async (client, m) => {
      const d = await get('https://animechan.io/api/v1/quotes/random').catch(() => null);
      const q = d && (d.data || d);
      if (!q || !q.content) return m.reply('Quote service is unavailable right now.');
      m.reply(`🎴 *${bi('ANIME QUOTE')}*\n\n"${q.content}"\n\n— ${q.character && q.character.name || q.character} (${q.anime && q.anime.name || q.anime})`);
    },
  },
  {
    command: ['animesearch', 'anime2', 'mal'], description: 'Search for an anime (.animesearch naruto)', category: 'anime',
    handler: async (client, m, { text }) => {
      if (!text) return m.reply('Usage: *.animesearch naruto*');
      const d = await get(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(text)}&limit=1`);
      const a = d && d.data && d.data[0];
      if (!a) return m.reply('Anime not found.');
      const cap = `🎴 *${a.title}*\n\n⭐ Score: ${a.score || 'n/a'}   📺 Episodes: ${a.episodes || '?'}\n📅 ${a.aired && a.aired.string || ''}\n🏷️ ${(a.genres || []).map(g => g.name).join(', ')}\n\n${clip(a.synopsis || 'No synopsis.', 700)}`;
      if (a.images && a.images.jpg && a.images.jpg.large_image_url) await client.sendMessage(m.chat, { image: { url: a.images.jpg.large_image_url }, caption: cap }, { quoted: m });
      else m.reply(cap);
    },
  },
];
