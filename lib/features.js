'use strict';
/**
 * SMILEY CYMOR MD — feature hooks.
 * Plugins that need to watch EVERY message (anti-spam, anti-viewonce, auto-react…)
 * or group join/leave events register a hook here instead of editing the core:
 *
 *   const features = require('../lib/features');
 *   features.onMessage('antispam', async (client, m, ctx) => { ... });
 *   features.onGroupUpdate('welcome', async (client, update, metadata) => { ... });
 *
 * Hooks are keyed by name, so a plugin hot-reload replaces the old hook.
 * A hook that throws never breaks the bot.
 */
const msgHooks = new Map();
const groupHooks = new Map();

module.exports = {
  onMessage: (name, fn) => msgHooks.set(name, fn),
  onGroupUpdate: (name, fn) => groupHooks.set(name, fn),
  async runMessage(client, m, ctx) {
    for (const [name, fn] of msgHooks) {
      try { if ((await fn(client, m, ctx)) === 'stop') return 'stop'; }
      catch (e) { console.error(`[features] message hook "${name}" failed:`, e.message); }
    }
  },
  async runGroupUpdate(client, update, metadata) {
    for (const [name, fn] of groupHooks) {
      try { await fn(client, update, metadata); }
      catch (e) { console.error(`[features] group hook "${name}" failed:`, e.message); }
    }
  },
};
