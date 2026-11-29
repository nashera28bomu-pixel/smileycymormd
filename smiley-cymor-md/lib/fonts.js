'use strict';

/**
 * SMILEY CYMOR MD — text styles (Unicode "fonts").
 * sc()   ꜱᴍᴀʟʟ ᴄᴀᴘꜱ
 * bi()   𝘽𝙤𝙡𝙙 𝙄𝙩𝙖𝙡𝙞𝙘 (sans)
 * mono() 𝙼𝚘𝚗𝚘𝚜𝚙𝚊𝚌𝚎
 * fancy() 𝓢𝓬𝓻𝓲𝓹𝓽 bold
 * bold() 𝗕𝗼𝗹𝗱 (sans)
 */
const SMALL = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 'ꜱ', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };

const range = (upStart, lowStart, digStart) => s => [...String(s)].map(c => {
  const k = c.codePointAt(0);
  if (k >= 65 && k <= 90) return String.fromCodePoint(upStart + k - 65);
  if (k >= 97 && k <= 122) return String.fromCodePoint(lowStart + k - 97);
  if (digStart && k >= 48 && k <= 57) return String.fromCodePoint(digStart + k - 48);
  return c;
}).join('');

const sc = s => [...String(s)].map(c => SMALL[c.toLowerCase()] || c).join('');
const bi = range(0x1D63C, 0x1D656);                 // 𝘼𝙗𝙘
const mono = range(0x1D670, 0x1D68A, 0x1D7F6);      // 𝙰𝚋𝚌
const fancy = range(0x1D4D0, 0x1D4EA);              // 𝓐𝓫𝓬
const bold = range(0x1D5D4, 0x1D5EE, 0x1D7EC);      // 𝗔𝗯𝗰

module.exports = { sc, bi, mono, fancy, bold };
