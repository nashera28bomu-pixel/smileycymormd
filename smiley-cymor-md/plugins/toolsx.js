'use strict';

const { get, pick, rand, fmt, clip, target } = require('../lib/xhelp');
const { bi, sc, mono, fancy, bold } = require('../lib/fonts');
const crypto = require('crypto');

const MORSE = { a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---', k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-', u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.' };
const UNMORSE = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));
const COINS = { btc: 'bitcoin', eth: 'ethereum', sol: 'solana', bnb: 'binancecoin', xrp: 'ripple', doge: 'dogecoin', ada: 'cardano', usdt: 'tether', ltc: 'litecoin', trx: 'tron', ton: 'the-open-network' };
const ZONES = { nairobi: 'Africa/Nairobi', kenya: 'Africa/Nairobi', lagos: 'Africa/Lagos', nigeria: 'Africa/Lagos', accra: 'Africa/Accra', johannesburg: 'Africa/Johannesburg', cairo: 'Africa/Cairo', london: 'Europe/London', paris: 'Europe/Paris', berlin: 'Europe/Berlin', dubai: 'Asia/Dubai', mumbai: 'Asia/Kolkata', india: 'Asia/Kolkata', tokyo: 'Asia/Tokyo', beijing: 'Asia/Shanghai', singapore: 'Asia/Singapore', sydney: 'Australia/Sydney', newyork: 'America/New_York', chicago: 'America/Chicago', la: 'America/Los_Angeles', losangeles: 'America/Los_Angeles', saopaulo: 'America/Sao_Paulo', moscow: 'Europe/Moscow' };

const need = (m, text, usage) => { if (!text) { m.reply(usage); return true; } return false; };

module.exports = [
  {
    command: ['qr'], aliases: ['qrcode'], description: 'Turn text or a link into a QR code', category: 'tools',
    handler: async (client, m, { text }) => {
      if (need(m, text, 'Usage: *.qr https://example.com*')) return;
      await client.sendMessage(m.chat, { image: { url: `https://api.qrserver.com/v1/create-qr-code/?size=700x700&margin=12&data=${encodeURIComponent(text)}` }, caption: `🔳 ${bi('QR CODE')}` }, { quoted: m });
    },
  },
  {
    command: ['shorten'], aliases: ['tinyurl', 'short'], description: 'Shorten a long link', category: 'tools',
    handler: async (client, m, { text }) => {
      if (need(m, text, 'Usage: *.shorten https://very-long-link.com/...*')) return;
      const r = await get(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(text.trim())}`);
      m.reply(`🔗 ${r}`);
    },
  },
  {
    command: ['fancy'], aliases: ['fonts', 'style'], description: 'Convert text into fancy fonts', category: 'tools',
    handler: async (client, m, { text }) => {
      if (need(m, text, 'Usage: *.fancy Smiley Cymor*')) return;
      m.reply(`✨ *${bi('FANCY FONTS')}*\n\n1️⃣ ${bold(text)}\n\n2️⃣ ${bi(text)}\n\n3️⃣ ${fancy(text)}\n\n4️⃣ ${mono(text)}\n\n5️⃣ ${sc(text)}`);
    },
  },
  {
    command: ['binary'], aliases: ['tobinary'], description: 'Text → binary', category: 'tools',
    handler: async (client, m, { text }) => { if (need(m, text, 'Usage: *.binary hello*')) return; m.reply([...Buffer.from(text, 'utf8')].map(b => b.toString(2).padStart(8, '0')).join(' ')); },
  },
  {
    command: ['unbinary'], aliases: ['frombinary'], description: 'Binary → text', category: 'tools',
    handler: async (client, m, { text }) => {
      if (need(m, text, 'Usage: *.unbinary 01101000 01101001*')) return;
      const bytes = text.trim().split(/\s+/).map(b => parseInt(b, 2));
      if (bytes.some(Number.isNaN)) return m.reply('That is not valid binary.');
      m.reply(Buffer.from(bytes).toString('utf8'));
    },
  },
  {
    command: ['morse'], description: 'Text → morse code', category: 'tools',
    handler: async (client, m, { text }) => { if (need(m, text, 'Usage: *.morse sos*')) return; m.reply([...text.toLowerCase()].map(c => (c === ' ' ? '/' : MORSE[c] || '')).filter(Boolean).join(' ')); },
  },
  {
    command: ['unmorse'], description: 'Morse code → text', category: 'tools',
    handler: async (client, m, { text }) => { if (need(m, text, 'Usage: *.unmorse ... --- ...*')) return; m.reply(text.trim().split(' ').map(c => (c === '/' ? ' ' : UNMORSE[c] || '?')).join('')); },
  },
  {
    command: ['base64'], aliases: ['b64'], description: 'Encode text to Base64', category: 'tools',
    handler: async (client, m, { text }) => { if (need(m, text, 'Usage: *.base64 hello*')) return; m.reply(Buffer.from(text, 'utf8').toString('base64')); },
  },
  {
    command: ['unbase64'], aliases: ['b64d'], description: 'Decode Base64 to text', category: 'tools',
    handler: async (client, m, { text }) => { if (need(m, text, 'Usage: *.unbase64 aGVsbG8=*')) return; m.reply(Buffer.from(text.trim(), 'base64').toString('utf8')); },
  },
  {
    command: ['password'], aliases: ['genpass'], description: 'Generate a strong random password', category: 'tools',
    handler: async (client, m, { text }) => {
      const n = Math.min(Math.max(parseInt(text) || 16, 8), 64);
      const set = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*?';
      let out = ''; for (let i = 0; i < n; i++) out += set[crypto.randomInt(set.length)];
      m.reply(`🔐 *${bi('PASSWORD')}* (${n})\n\n\`${out}\`\n\n_Generated on the spot — it is not stored._`);
    },
  },
  {
    command: ['readmore'], description: 'Hide text behind a "Read more" link (.readmore top|hidden)', category: 'tools',
    handler: async (client, m, { text }) => {
      if (need(m, text, 'Usage: *.readmore visible part | hidden part*')) return;
      const [a, ...b] = text.split('|');
      m.reply(`${a.trim()}${'​'.repeat(4001)}${b.join('|').trim()}`);
    },
  },
  {
    command: ['crypto'], aliases: ['coin', 'price'], description: 'Live crypto price (.crypto btc)', category: 'tools',
    handler: async (client, m, { text }) => {
      const t = String(text || 'bitcoin').trim().toLowerCase(), id = COINS[t] || t;
      const d = await get(`https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(id)}&vs_currencies=usd,kes,eur&include_24hr_change=true`);
      const x = d && d[id];
      if (!x) return m.reply('Coin not found. Try *.crypto btc* or a name like *dogecoin*.');
      const ch = x.usd_24h_change || 0;
      m.reply(`🪙 *${bi(id.toUpperCase())}*\n\n💵 USD  ⟶ $${fmt(x.usd)}\n💶 EUR  ⟶ €${fmt(x.eur)}\n🇰🇪 KES  ⟶ ${fmt(x.kes)}\n${ch >= 0 ? '📈' : '📉'} 24h ⟶ ${ch.toFixed(2)}%`);
    },
  },
  {
    command: ['convert'], aliases: ['currency', 'fx'], description: 'Currency converter (.convert 100 usd kes)', category: 'tools',
    handler: async (client, m, { text }) => {
      const p = String(text || '').trim().split(/\s+/);
      const amt = Number(p[0]), from = (p[1] || '').toUpperCase(), to = (p[2] || '').toUpperCase();
      if (!amt || !from || !to) return m.reply('Usage: *.convert 100 usd kes*');
      const d = await get(`https://open.er-api.com/v6/latest/${from}`);
      const r = d && d.rates && d.rates[to];
      if (!r) return m.reply('Unknown currency code.');
      m.reply(`💱 *${fmt(amt)} ${from}* = *${fmt((amt * r).toFixed(2))} ${to}*\n${sc('rate')}: 1 ${from} = ${r} ${to}`);
    },
  },
  {
    command: ['country'], description: 'Facts about a country', category: 'tools',
    handler: async (client, m, { text }) => {
      if (need(m, text, 'Usage: *.country kenya*')) return;
      const d = await get(`https://restcountries.com/v3.1/name/${encodeURIComponent(text)}?fields=name,capital,population,region,subregion,languages,currencies,flags,area,timezones,idd`);
      const c = Array.isArray(d) && d[0];
      if (!c) return m.reply('Country not found.');
      const cap = `${c.flags && c.flags.emoji || '🌍'} *${c.name.common}* — ${c.name.official}\n\n🏛️ Capital: ${(c.capital || []).join(', ')}\n🌍 Region: ${c.region} · ${c.subregion || ''}\n👥 Population: ${fmt(c.population)}\n📐 Area: ${fmt(c.area)} km²\n🗣️ Languages: ${Object.values(c.languages || {}).join(', ')}\n💰 Currency: ${Object.values(c.currencies || {}).map(x => `${x.name} (${x.symbol})`).join(', ')}\n📞 Dial code: ${c.idd && c.idd.root || ''}${(c.idd && c.idd.suffixes || [])[0] || ''}`;
      if (c.flags && c.flags.png) await client.sendMessage(m.chat, { image: { url: c.flags.png }, caption: cap }, { quoted: m }); else m.reply(cap);
    },
  },
  {
    command: ['wiki'], aliases: ['wikipedia'], description: 'Wikipedia summary', category: 'tools',
    handler: async (client, m, { text }) => {
      if (need(m, text, 'Usage: *.wiki albert einstein*')) return;
      const s = await get(`https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(text)}&limit=1&format=json`);
      const title = s && s[1] && s[1][0];
      if (!title) return m.reply('No Wikipedia article found.');
      const d = await get(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`);
      const cap = `📖 *${d.title}*\n\n${clip(d.extract, 1200)}\n\n🔗 ${d.content_urls && d.content_urls.desktop && d.content_urls.desktop.page}`;
      if (d.thumbnail && d.thumbnail.source) await client.sendMessage(m.chat, { image: { url: d.thumbnail.source }, caption: cap }, { quoted: m }); else m.reply(cap);
    },
  },
  {
    command: ['tvshow'], aliases: ['series'], description: 'Info on a TV show', category: 'tools',
    handler: async (client, m, { text }) => {
      if (need(m, text, 'Usage: *.tvshow breaking bad*')) return;
      const d = await get(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(text)}`).catch(() => null);
      if (!d) return m.reply('Show not found.');
      const cap = `📺 *${d.name}* (${(d.premiered || '').slice(0, 4)})\n\n⭐ ${d.rating && d.rating.average || 'n/a'}   🎭 ${(d.genres || []).join(', ')}\n📡 ${d.network && d.network.name || d.webChannel && d.webChannel.name || ''} · ${d.status}\n\n${clip(String(d.summary || '').replace(/<[^>]+>/g, ''), 700)}`;
      if (d.image && d.image.original) await client.sendMessage(m.chat, { image: { url: d.image.original }, caption: cap }, { quoted: m }); else m.reply(cap);
    },
  },
  {
    command: ['horoscope'], aliases: ['horo'], description: 'Daily horoscope (.horoscope leo)', category: 'tools',
    handler: async (client, m, { text }) => {
      const sign = String(text || '').trim().toLowerCase();
      const signs = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'];
      if (!signs.includes(sign)) return m.reply(`Usage: *.horoscope leo*\n\n${signs.join(', ')}`);
      const d = await get(`https://horoscope-app-api.vercel.app/api/v1/get-horoscope/daily?sign=${sign}&day=TODAY`);
      const t = d && d.data && d.data.horoscope_data;
      if (!t) return m.reply('Horoscope service is unavailable right now.');
      m.reply(`🔮 *${bi(sign.toUpperCase())}* — today\n\n${t}`);
    },
  },
  {
    command: ['pokedex'], aliases: ['pokemon'], description: 'Pokémon info (.pokedex pikachu)', category: 'tools',
    handler: async (client, m, { text }) => {
      if (need(m, text, 'Usage: *.pokedex pikachu*')) return;
      const d = await get(`https://pokeapi.co/api/v2/pokemon/${encodeURIComponent(text.trim().toLowerCase())}`).catch(() => null);
      if (!d) return m.reply('Pokémon not found.');
      const st = Object.fromEntries(d.stats.map(s => [s.stat.name, s.base_stat]));
      const cap = `⚡ *${d.name.toUpperCase()}* #${d.id}\n\n🧬 Type: ${d.types.map(t => t.type.name).join(' / ')}\n📏 ${d.height / 10} m · ⚖️ ${d.weight / 10} kg\n❤️ HP ${st.hp}  ⚔️ ATK ${st.attack}  🛡️ DEF ${st.defense}\n💨 SPD ${st.speed}\n🎯 Abilities: ${d.abilities.map(a => a.ability.name).join(', ')}`;
      const img = d.sprites && (d.sprites.other && d.sprites.other['official-artwork'].front_default || d.sprites.front_default);
      if (img) await client.sendMessage(m.chat, { image: { url: img }, caption: cap }, { quoted: m }); else m.reply(cap);
    },
  },
  {
    command: ['ghuser'], aliases: ['githubuser'], description: 'GitHub profile lookup', category: 'tools',
    handler: async (client, m, { text }) => {
      if (need(m, text, 'Usage: *.ghuser torvalds*')) return;
      const d = await get(`https://api.github.com/users/${encodeURIComponent(text.trim())}`).catch(() => null);
      if (!d) return m.reply('GitHub user not found.');
      const cap = `🐙 *${d.name || d.login}* (@${d.login})\n\n${d.bio || ''}\n\n📦 Repos: ${d.public_repos}  👥 Followers: ${d.followers}  ➡️ Following: ${d.following}\n📍 ${d.location || '—'}\n🔗 ${d.html_url}`;
      await client.sendMessage(m.chat, { image: { url: d.avatar_url }, caption: cap }, { quoted: m });
    },
  },
  {
    command: ['iplookup'], aliases: ['ipinfo'], description: 'Look up an IP address', category: 'tools',
    handler: async (client, m, { text }) => {
      if (need(m, text, 'Usage: *.iplookup 8.8.8.8*')) return;
      const d = await get(`https://ipapi.co/${encodeURIComponent(text.trim())}/json/`);
      if (!d || d.error) return m.reply('Could not look that IP up.');
      m.reply(`🌐 *${d.ip}*\n\n📍 ${d.city}, ${d.region}, ${d.country_name}\n🏢 ${d.org}\n🕒 ${d.timezone}\n🗺️ ${d.latitude}, ${d.longitude}`);
    },
  },
  {
    command: ['worldtime'], aliases: ['timein'], description: 'Current time in a city (.worldtime tokyo)', category: 'tools',
    handler: async (client, m, { text }) => {
      const key = String(text || 'nairobi').toLowerCase().replace(/[^a-z]/g, '');
      const zone = ZONES[key] || (text && text.includes('/') ? text.trim() : null);
      if (!zone) return m.reply(`Unknown city. Try: ${Object.keys(ZONES).slice(0, 12).join(', ')} — or a zone like *Asia/Tokyo*`);
      try {
        const t = new Intl.DateTimeFormat('en-GB', { timeZone: zone, weekday: 'long', day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
        m.reply(`🕒 *${zone}*\n\n${t}`);
      } catch { m.reply('Invalid time zone.'); }
    },
  },
];
