<div align="center">

<img src="media/logo.png" width="220" alt="SMILEY CYMOR MD">

# 😄 SMILEY CYMOR MD
### *No one does it better than me*

A multi-device WhatsApp bot — chat, download, play, earn and do more.

**Owner:** Legendary Smiley Cymor · **WhatsApp:** [wa.me/254113821327](https://wa.me/254113821327)
**Channel:** [SMILEY CYMOR MD USERS](https://whatsapp.com/channel/0029VbBq8Y1HQbS0YTkiYk0E)

⚡ Crafted by CymorTechServices

[![Deploy to Heroku](https://www.herokucdn.com/deploy/button.svg)](https://heroku.com/deploy?template=https://github.com/cymortechservices/smileycymormd)

*(the button above only works once this repo is on GitHub — see **Deploy** below)*

</div>

---

## ✨ Features

- **One-message, colour-coded menu** — every category has its own colour and icon, a live bot card (uptime, RAM, mode, time), and a "View Channel" / "Chat Owner" button baked into the same message.
- **600+ commands across 19 categories**, including:
  - 🤖 AI & chat, 📥 downloads (YouTube/TikTok/Instagram/Facebook…), 🎬 media tools, 🔄 converters, ✨ effects, 🛠️ utilities, 💻 coding, ⚽ football, 🔎 search/stalk
  - 🎮 **Games** — tic-tac-toe, hangman, trivia, riddles, word scramble, quick math, 8-ball, dice, RPS, slots, truth/dare and more
  - 💰 **Economy** — wallet, bank, daily/weekly rewards, work, give, gamble, rob, leaderboard
  - 🎴 **Anime** — waifu/neko pictures, reaction GIFs (hug, kiss, pat, slap…), anime quotes and search
  - 🎉 **Fun** — compliments, roasts, pickup lines, ship meter, dad jokes, memes, cat/dog pictures
  - 🧰 **Smart tools** — QR codes, link shortening, fancy fonts, base64/binary/morse, password generator, live crypto prices, currency conversion, country/Wikipedia/Pokédex lookups, world clock
  - 👥 **Group power** — group info, staff list, warn system with auto-kick, lock/unlock, invite, reset link
  - 💬 **Chat control** (owner-only) — privacy settings, archive/pin/mute, contact cards, location pins, WhatsApp lookups
  - 👑 **Owner zone** — read/change/delete Heroku config vars from your own DM (secrets like `SESSION` stay masked)
- **View-once saver, with consent** — react with any emoji to a view-once photo/video **you** (the owner) received, and the bot re-sends it to your own WhatsApp DM before it disappears. Nothing is captured automatically, silently, or from other people's chats — only the owner can trigger it, only after seeing the content themselves. Turn it off with `VV_REACT_SAVE=false`.
- **Auto-follow channel** — every number that pairs with this bot automatically follows the **SMILEY CYMOR MD USERS** WhatsApp channel on connect. This is on by default; disclose it to your users, or turn it off with `AUTO_FOLLOW_CHANNEL=false`.
- A breathtaking **pair website**: an old-TV hacking intro, the name sliding aside as the logo fades in, then a polished number-entry and pairing-code screen with one-click deploy buttons.

## 🚀 Quick start

1. **Get your Session ID** — open the SMILEY CYMOR MD pair website, watch the intro, enter your number (digits only, no `+`), then in WhatsApp go to **Linked devices → Link a device → Link with phone number instead** and type the code shown. A session ID starting with `cymor` is sent to your own WhatsApp.
2. **Deploy** with that Session ID on any platform below.

## ☁️ Deploy

### 🟣 Heroku — one click
Once this code is in **your own** GitHub repo, the button at the top of this README (or `https://heroku.com/deploy?template=https://github.com/<you>/<repo>`) takes you straight to Heroku: paste your `SESSION`, set `DEV`, click **Deploy**, then make sure the **web** dyno is turned **ON** under *Resources*.
> The button shows `cymortechservices/smileycymormd` until you push this repo to GitHub — the included GitHub Action (`.github/workflows/extract-zip.yml`) rewrites it to your own `owner/repo` automatically on first push, or run it manually from the **Actions** tab.

### 🟢 Render
New → Web Service → connect your fork (or use `render.yaml`). Build: `npm install` · Start: `node index.js` · add env `SESSION`. On the free plan, ping `https://<your-app>.onrender.com/uptime` every 5 minutes (UptimeRobot) so it stays awake.

### 🖥️ Panel / VPS
Upload the zip, edit **`.Env`** and fill only `SESSION=`. Start with `node index.js` (Node 22+).
```bash
npm install
npm i -g pm2
pm2 start index.js --name smiley-cymor-md && pm2 save
```

## ⚙️ Environment variables

| Variable | Required | Meaning |
|---|---|---|
| `SESSION` | ✅ | Session ID from the pair site (starts with `cymor`) |
| `DEV` | recommended | Owner number(s), no `+`, comma separated (default `254113821327`) |
| `BOTNAME` | no | Display name (default `SMILEY CYMOR MD`) |
| `DATABASE_URL` | no | PostgreSQL URL. Empty = local JSON file database |
| `PAIR_URL` | no | Your pair site URL — enables the `.pair` command |
| `GITHUB_REPO` | no | `yourname/smiley-cymor-md` — enables `.zip` and `.update` |
| `HEROKU_API`, `APP_NAME` | no | Needed for `.update`, and for the owner-only `.vars`/`.getvar`/`.setvar`/`.delvar` commands |
| `AUTO_FOLLOW_CHANNEL` | no | Set to `false` to stop new numbers auto-following the channel (default: **on**) |
| `VV_REACT_SAVE` | no | Set to `false` to disable the owner's view-once reaction saver (default: **on**) |
| `WARN_LIMIT` | no | Warnings before `.warn` auto-removes a member (default `3`) |
| `TELEGRAM_BOT_TOKEN` | no | Only for the `.tg` sticker-pack command |

## 🎛️ Menu
Send `.menu` for the full colour-coded single-message menu, `.menu downloads` (any category) for descriptions, or `.menu all` for a flat list. Switch style with `.menutype button/video/image/link/text` (default `button`). Replace `media/menu.jpg` / `media/menu.mp4` to change the artwork.

## 🙏 Credits
Built on a Baileys-based multi-device framework. Extra command ideas and inspiration drawn from the open-source **GAAJU-XMD** (Apache-2.0) and **Suhail-Md** (MIT) projects — thank you to their authors and contributors.

## 🔐 Security notes
* Your **Session ID is a password** — never share it.
* Owner-only Heroku variable commands never print `SESSION` or `HEROKU_API` back into chat.
* The view-once saver only acts on the owner's own reaction to media the owner can already see — it never captures media automatically or on anyone else's behalf.
* This build runs **only the code in this folder**. The original script downloaded code from another GitHub repo on every start; that has been removed.

## 📄 License
MIT. Original work © 2025 Nick Hunter; SMILEY CYMOR MD modifications © 2026 Legendary Smiley Cymor (see `LICENSE`).
