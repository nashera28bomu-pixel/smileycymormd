'use strict';
/** SMILEY CYMOR MD — small shared helpers for the extra command packs */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');

const axios = () => global.axios || require('axios');
const get = async (url, opt = {}) => (await axios().get(url, { timeout: 20000, headers: { 'User-Agent': 'Mozilla/5.0 (SmileyCymorMD)' }, ...opt })).data;
const pick = a => a[Math.floor(Math.random() * a.length)];
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const num = jid => String(jid || '').split('@')[0].split(':')[0];
const tag = jid => '@' + num(jid);
const fmt = n => Number(n).toLocaleString('en-US');
const clip = (s, n = 1500) => (String(s).length > n ? String(s).slice(0, n) + '…' : String(s));

// who is the command aimed at? mention > replied message > typed number
function target(m, text) {
  if (m.mentionedJid && m.mentionedJid[0]) return m.mentionedJid[0];
  if (m.quoted && m.quoted.sender) return m.quoted.sender;
  const digits = String(text || '').replace(/[^0-9]/g, '');
  if (digits.length >= 7 && digits.length <= 15) return digits + '@s.whatsapp.net';
  return null;
}

// download a GIF and convert to mp4 so WhatsApp can play it as a looping gif
async function gifToMp4(url) {
  const buf = Buffer.from((await axios().get(url, { responseType: 'arraybuffer', timeout: 25000 })).data);
  const ffmpeg = require('ffmpeg-static');
  const inFile = path.join(os.tmpdir(), `vv_in_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.gif`);
  const outFile = inFile.replace(/\.gif$/, '.mp4');
  fs.writeFileSync(inFile, buf);
  await new Promise((resolve, reject) => {
    execFile(ffmpeg, ['-y', '-i', inFile, '-movflags', '+faststart', '-pix_fmt', 'yuv420p', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', outFile], err => err ? reject(err) : resolve());
  });
  const out = fs.readFileSync(outFile);
  try { fs.unlinkSync(inFile); fs.unlinkSync(outFile); } catch {}
  return out;
}

module.exports = { get, pick, rand, sleep, num, tag, fmt, clip, target, gifToMp4 };
