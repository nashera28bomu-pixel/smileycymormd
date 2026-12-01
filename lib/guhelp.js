'use strict';
/** SMILEY CYMOR MD — shared helpers for the gu-*.js command packs */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const brand = require('../brand');
const { get, pick, clip, tag, num } = require('./xhelp');

const axios = () => global.axios || require('axios');
const tmp = (ext = '') => path.join(os.tmpdir(), `smc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`);
const footer = `${brand.name} • ${brand.poweredBy}`;

// ── view-once unwrapping (V1, V2, V2Extension) ─────────────────────────────
const unwrapVO = msg => {
  if (!msg) return null;
  return msg.viewOnceMessageV2Extension?.message || msg.viewOnceMessageV2?.message || msg.viewOnceMessage?.message || null;
};
const isViewOnceNode = node => !!(node && (node.viewOnce === true));

/** returns { type:'imageMessage'|'videoMessage'|'audioMessage', node } for a (possibly wrapped) message */
function mediaNode(message) {
  if (!message) return null;
  const inner = unwrapVO(message) || message;
  for (const t of ['imageMessage', 'videoMessage', 'audioMessage', 'stickerMessage', 'documentMessage']) {
    if (inner[t]) return { type: t, node: inner[t], wrapped: inner !== message || !!inner[t].viewOnce };
  }
  return null;
}

async function download(node, type) {
  const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
  const stream = await downloadContentFromMessage(node, type.replace('Message', ''));
  const chunks = [];
  for await (const c of stream) chunks.push(c);
  return Buffer.concat(chunks);
}

/** media from the quoted message (or the message itself). kinds: array of 'image','video','audio','sticker','document' */
async function quotedMedia(m, kinds) {
  const raw = m.msg?.contextInfo?.quotedMessage;
  const found = mediaNode(raw) || mediaNode(m.message);
  if (!found) return null;
  const kind = found.type.replace('Message', '');
  if (kinds && !kinds.includes(kind)) return null;
  return { kind, mime: found.node.mimetype || '', buffer: await download(found.node, found.type), node: found.node };
}

async function upload(buffer, ext = 'bin') {
  const { uploadToCatbox, uploadToTmpFiles, uploadToUguu } = require('./uploads');
  const f = tmp('.' + ext);
  fs.writeFileSync(f, buffer);
  try {
    for (const fn of [uploadToCatbox, uploadToTmpFiles, uploadToUguu]) {
      try { const u = await fn(f); if (u) return u; } catch {}
    }
    throw new Error('All upload hosts failed, try again later.');
  } finally { try { fs.unlinkSync(f); } catch {} }
}

const ffmpegBin = () => require('ffmpeg-static');
function ffmpeg(args) {
  return new Promise((res, rej) => execFile(ffmpegBin(), ['-y', '-hide_banner', '-loglevel', 'error', ...args], { timeout: 120000 }, e => (e ? rej(e) : res())));
}

/** try each async producer until one returns a truthy value */
async function firstOk(fns) {
  let last;
  for (const fn of fns) { try { const v = await fn(); if (v) return v; } catch (e) { last = e; } }
  if (last) throw last;
  return null;
}

/** walk any JSON and collect http(s) URLs, preferring media-looking ones */
function findUrls(obj, out = []) {
  if (!obj) return out;
  if (typeof obj === 'string') { if (/^https?:\/\//i.test(obj)) out.push(obj); return out; }
  if (Array.isArray(obj)) { obj.forEach(o => findUrls(o, out)); return out; }
  if (typeof obj === 'object') Object.values(obj).forEach(o => findUrls(o, out));
  return out;
}
const isVideoUrl = u => /\.(mp4|mov|webm|mkv)(\?|$)/i.test(u) || /video|mime_type=video|\/v\//i.test(u);
const isAudioUrl = u => /\.(mp3|m4a|opus|ogg|wav|aac)(\?|$)/i.test(u);
const isImageUrl = u => /\.(jpe?g|png|webp|gif)(\?|$)/i.test(u);

/** call a list of candidate API urls, return {json, urls} of the first that yields a usable media link */
async function apiMedia(candidates, want = 'video') {
  const test = want === 'audio' ? isAudioUrl : want === 'image' ? isImageUrl : isVideoUrl;
  let last;
  for (const url of candidates) {
    try {
      const json = await get(url, { timeout: 30000 });
      const urls = findUrls(json);
      const hit = urls.find(test) || (want === 'any' ? urls[0] : null) || urls.find(u => /download|dl|cdn|media|play/i.test(u) && !isImageUrl(u));
      if (hit) return { json, url: hit, urls };
    } catch (e) { last = e; }
  }
  throw new Error(last ? `All download servers failed (${last.message}).` : 'No downloadable media found for that link.');
}

const enc = encodeURIComponent;
const needText = (m, text, usage) => { if (!text) { m.reply(usage); return true; } return false; };
const sc = require('./fonts').sc;
const box = (title, lines) => `╭━━〔 *${title}* 〕━━⬣\n${lines.map(l => `┃ ${l}`).join('\n')}\n╰━━━━━━━━━━━━━━━━⬣\n> ${footer}`;

/** free AI text (no key) */
async function aiText(prompt, system = '') {
  const q = (system ? system + '\n\n' : '') + prompt;
  return firstOk([
    async () => { const t = await get(`https://text.pollinations.ai/${enc(q)}`, { timeout: 60000, responseType: 'text' }); return typeof t === 'string' && t.trim() ? t.trim() : null; },
    async () => { const j = await get(`https://api.siputzx.my.id/api/ai/gpt3?prompt=${enc(system || 'Be helpful.')}&content=${enc(prompt)}`, { timeout: 45000 }); return j?.data || null; },
  ]);
}

module.exports = { fs, path, os, tmp, footer, brand, get, pick, clip, tag, num, axios, unwrapVO, isViewOnceNode, mediaNode, download, quotedMedia, upload, ffmpeg, firstOk, findUrls, apiMedia, isVideoUrl, isAudioUrl, isImageUrl, enc, needText, sc, box, aiText };
