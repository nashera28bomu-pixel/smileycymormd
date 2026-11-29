'use strict';

const { clip } = require('../lib/xhelp');
const { bi } = require('../lib/fonts');

const SECRET = /^(SESSION|HEROKU_API|HEROKU_API_KEY)$/i;
const own = fn => async (client, m, c) => { if (!c.Owner) return c.reply(c.NotOwner); return fn(client, m, c); };
const heroku = () => {
  const key = process.env.HEROKU_API, app = process.env.APP_NAME;
  if (!key || !app) return null;
  const axios = global.axios || require('axios');
  const h = { Authorization: `Bearer ${key}`, Accept: 'application/vnd.heroku+json; version=3', 'Content-Type': 'application/json' };
  const url = `https://api.heroku.com/apps/${encodeURIComponent(app)}/config-vars`;
  return { get: async () => (await axios.get(url, { headers: h, timeout: 20000 })).data, patch: async b => (await axios.patch(url, b, { headers: h, timeout: 20000 })).data };
};
const need = () => 'Heroku is not linked. Set *HEROKU_API* and *APP_NAME* in your config vars first.';

module.exports = [
  {
    command: ['vars'], aliases: ['getvars'], description: 'List config var names (values hidden)', category: 'owner',
    handler: own(async (client, m, { reply }) => {
      const h = heroku(); if (!h) return reply(need());
      const v = await h.get();
      reply(`⚙️ *${bi('CONFIG VARS')}*\n\n${Object.keys(v).sort().map(k => `• ${k}`).join('\n')}\n\n_Use .getvar NAME to read one._`);
    }),
  },
  {
    command: ['getvar'], description: 'Read one config var', category: 'owner',
    handler: own(async (client, m, { text, reply }) => {
      const k = String(text || '').trim(); if (!k) return reply('Usage: *.getvar PREFIX*');
      if (SECRET.test(k)) return reply('🔒 That one is secret and will not be shown in chat.');
      const h = heroku(); if (!h) return reply(need());
      const v = await h.get();
      reply(k in v ? `⚙️ ${k} = ${clip(v[k], 500)}` : 'Not set.');
    }),
  },
  {
    command: ['setvar'], description: 'Set a config var and restart (.setvar NAME=value)', category: 'owner',
    handler: own(async (client, m, { text, reply }) => {
      const i = String(text || '').indexOf('='); if (i < 1) return reply('Usage: *.setvar PREFIX=.*');
      const k = text.slice(0, i).trim(), v = text.slice(i + 1).trim();
      if (SECRET.test(k)) return reply('🔒 Change that one from the Heroku dashboard.');
      const h = heroku(); if (!h) return reply(need());
      await h.patch({ [k]: v }); reply(`✅ ${k} saved. The app is restarting…`);
    }),
  },
  {
    command: ['delvar'], description: 'Remove a config var and restart', category: 'owner',
    handler: own(async (client, m, { text, reply }) => {
      const k = String(text || '').trim(); if (!k) return reply('Usage: *.delvar NAME*');
      if (SECRET.test(k)) return reply('🔒 Change that one from the Heroku dashboard.');
      const h = heroku(); if (!h) return reply(need());
      await h.patch({ [k]: null }); reply(`🗑️ ${k} removed. The app is restarting…`);
    }),
  },
];
