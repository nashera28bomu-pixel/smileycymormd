'use strict';
/** SMILEY CYMOR MD — extra anime pictures & reaction GIFs (SFW only, free public APIs). */
const { get, gifToMp4, target, tag, pick } = require('../lib/xhelp');
const { sc } = require('../lib/fonts');

const NB = 'https://nekos.best/api/v2/';
const WP = 'https://api.waifu.pics/sfw/';
const WI = 'https://api.waifu.im/search?is_nsfw=false&included_tags=';

// picture commands: try the first source, fall back to the second
const picture = (cmd, desc, sources, aliases = []) => ({
  command: [cmd], aliases, description: desc, category: 'anime',
  handler: async (client, m) => {
    let url, err;
    for (const src of sources) {
      try { url = await src(); if (url) break; } catch (e) { err = e; }
    }
    if (!url) throw new Error('image service unreachable right now, try again shortly');
    await client.sendMessage(m.chat, { image: { url }, caption: `🎴 ${sc(cmd)} • ${sc('smiley cymor md')}` }, { quoted: m });
  },
});
const nb = c => async () => (await get(NB + c)).results?.[0]?.url;
const wp = c => async () => (await get(WP + c)).url;
const wi = t => async () => (await get(WI + t)).images?.[0]?.url;

// reaction GIFs: "@user" optional
const reaction = (cmd, verb, emoji, nbCat, wpCat, aliases = []) => ({
  command: [cmd], aliases, description: `${verb} someone (reply / @mention)`, category: 'reactions',
  handler: async (client, m, { text }) => {
    const to = target(m, text);
    let url;
    try { url = (await get(NB + nbCat)).results?.[0]?.url; } catch {}
    if (!url) { try { url = (await get(WP + wpCat)).url; } catch {} }
    if (!url) throw new Error('GIF service unreachable right now');
    const buf = await gifToMp4(url);
    const line = to ? `${emoji} ${tag(m.sender)} ${verb} ${tag(to)}` : `${emoji} ${tag(m.sender)} ${verb} everyone`;
    await client.sendMessage(m.chat, { video: buf, gifPlayback: true, caption: line, mentions: to ? [m.sender, to] : [m.sender] }, { quoted: m });
  },
});

module.exports = [
  picture('husbando', 'Random husbando', [nb('husbando')]),
  picture('kitsune', 'Random kitsune (fox girl)', [nb('kitsune')]),
  picture('maid', 'Random maid picture', [wi('maid')]),
  picture('uniform', 'Random school-uniform picture', [wi('uniform')]),
  reaction('smug', 'smirks at', '😏', 'smug', 'smug'),
];
