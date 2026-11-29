'use strict';

const { get, pick, rand, tag, target, clip } = require('../lib/xhelp');
const wallet = require('../lib/wallet');
const { bi } = require('../lib/fonts');

// ── tic-tac-toe ──────────────────────────────────────────────────────────────
const ttt = new Map(); // chat -> { board, turn, x, o }
const EMPTY = Array(9).fill(null);
const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const render = b => b.map((v, i) => v || (i + 1)).reduce((s, v, i) => s + v + (i % 3 === 2 ? '\n' : ' | '), '');
const winner = b => { for (const [a, c, d] of LINES) if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a]; return b.every(Boolean) ? 'draw' : null; };

// ── hangman ──────────────────────────────────────────────────────────────────
const HANGMAN_WORDS = ['javascript', 'whatsapp', 'baileys', 'computer', 'keyboard', 'internet', 'software', 'elephant', 'dinosaur', 'mountain', 'universe', 'notebook', 'triangle', 'umbrella', 'sandwich'];
const hangman = new Map(); // chat -> { word, guessed:Set, wrong, max }
function hangFig(wrong) {
  const stages = [
    '  +---+\n      |\n      |\n      |\n     ===',
    '  +---+\n  O   |\n      |\n      |\n     ===',
    '  +---+\n  O   |\n  |   |\n      |\n     ===',
    '  +---+\n  O   |\n /|   |\n      |\n     ===',
    '  +---+\n  O   |\n /|\\  |\n      |\n     ===',
    '  +---+\n  O   |\n /|\\  |\n /    |\n     ===',
    '  +---+\n  O   |\n /|\\  |\n / \\  |\n     ===',
  ];
  return '```\n' + (stages[Math.min(wrong, stages.length - 1)]) + '\n```';
}

// ── scramble ──────────────────────────────────────────────────────────────────
const SCRAMBLE_WORDS = ['smiley', 'cymor', 'baileys', 'whatsapp', 'pairing', 'session', 'dolphin', 'volcano', 'library', 'mystery', 'blanket', 'journey'];
const scramble = new Map(); // chat -> { word }
const shuffle = w => { const a = [...w]; for (let i = a.length - 1; i > 0; i--) { const j = rand(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a.join(''); };

const coinReward = (jid, amt) => { const u = wallet.user(jid); u.wallet += amt; wallet.markDirty(); };

module.exports = [
  // ── tic-tac-toe ──
  {
    command: ['tictactoe', 'ttt'], description: 'Start tic-tac-toe (tag an opponent)', category: 'games',
    handler: async (client, m, { text }) => {
      const opp = target(m, text);
      if (!opp) return m.reply('Tag someone to challenge: *.ttt @user*');
      if (opp === m.sender) return m.reply('You cannot play yourself 😅');
      ttt.set(m.chat, { board: [...EMPTY], turn: m.sender, x: m.sender, o: opp });
      client.sendMessage(m.chat, { text: `⭕ *${bi('TIC TAC TOE')}*\n\n❌ ${tag(m.sender)}  vs  ⭕ ${tag(opp)}\n\n${render(EMPTY)}\n\n${tag(m.sender)}'s turn — reply *1-9* (no prefix) to play, or *giveup*.`, mentions: [m.sender, opp] }, { quoted: m });
    },
  },
  {
    command: [], noprefix: [...'123456789'.split(''), 'giveup'], category: 'games', description: 'Tic-tac-toe moves',
    handler: async (client, m, { body, sender }) => {
      const g = ttt.get(m.chat);
      if (!g) return;
      if (body.trim().toLowerCase() === 'giveup') {
        if (![g.x, g.o].includes(sender)) return;
        ttt.delete(m.chat);
        return client.sendMessage(m.chat, { text: `🏳️ ${tag(sender)} gave up.`, mentions: [sender] }, { quoted: m });
      }
      const i = Number(body.trim()) - 1;
      if (i < 0 || i > 8 || sender !== g.turn || g.board[i]) return;
      g.board[i] = sender === g.x ? '❌' : '⭕';
      const w = winner(g.board);
      if (w) {
        ttt.delete(m.chat);
        if (w === 'draw') return client.sendMessage(m.chat, { text: `🤝 It's a draw!\n\n${render(g.board)}` }, { quoted: m });
        const winnerJid = w === '❌' ? g.x : g.o;
        const u = wallet.user(winnerJid); u.wins++; u.wallet += 20; wallet.markDirty();
        return client.sendMessage(m.chat, { text: `🏆 ${tag(winnerJid)} wins! +20 coins\n\n${render(g.board)}`, mentions: [winnerJid] }, { quoted: m });
      }
      g.turn = g.turn === g.x ? g.o : g.x;
      client.sendMessage(m.chat, { text: `${render(g.board)}\n\n${tag(g.turn)}'s turn`, mentions: [g.turn] }, { quoted: m });
    },
  },
  // ── hangman ──
  {
    command: ['hangman', 'hang'], description: 'Start a game of hangman', category: 'games',
    handler: async (client, m) => {
      const word = pick(HANGMAN_WORDS);
      hangman.set(m.chat, { word, guessed: new Set(), wrong: 0 });
      const masked = word.replace(/[a-z]/gi, '_ ');
      client.sendMessage(m.chat, { text: `🪢 *${bi('HANGMAN')}*\n\n${hangFig(0)}\n\n${masked}\n\nGuess a letter: *.guess a*` }, { quoted: m });
    },
  },
  {
    command: ['guess'], description: 'Guess a hangman letter', category: 'games',
    handler: async (client, m, { text }) => {
      const g = hangman.get(m.chat);
      if (!g) return m.reply('No hangman game running. Start one: *.hangman*');
      const letter = String(text || '').trim().toLowerCase()[0];
      if (!letter || !/[a-z]/.test(letter)) return m.reply('Usage: *.guess a*');
      if (g.guessed.has(letter)) return m.reply('Already guessed that letter.');
      g.guessed.add(letter);
      if (!g.word.includes(letter)) g.wrong++;
      const masked = [...g.word].map(c => (g.guessed.has(c) ? c : '_')).join(' ');
      if (!masked.includes('_')) { hangman.delete(m.chat); coinReward(m.sender, 15); return client.sendMessage(m.chat, { text: `🎉 Solved it! The word was *${g.word}*. +15 coins` }, { quoted: m }); }
      if (g.wrong >= 6) { hangman.delete(m.chat); return client.sendMessage(m.chat, { text: `${hangFig(6)}\n\n💀 You lost! The word was *${g.word}*` }, { quoted: m }); }
      client.sendMessage(m.chat, { text: `${hangFig(g.wrong)}\n\n${masked}\n\nWrong guesses: ${g.wrong}/6` }, { quoted: m });
    },
  },
  // ── trivia ──
  {
    command: ['trivia', 'quiz'], description: 'A random trivia question', category: 'games',
    handler: async (client, m) => {
      const d = await get('https://opentdb.com/api.php?amount=1&type=multiple');
      const q = d && d.results && d.results[0];
      if (!q) return m.reply('Trivia service is unavailable right now, try again shortly.');
      const decode = s => s.replace(/&#?\w+;/g, e => ({ '&quot;': '"', '&#039;': "'", '&amp;': '&', '&eacute;': 'é' }[e] || e));
      const opts = [...q.incorrect_answers.map(decode), decode(q.correct_answer)].sort(() => Math.random() - 0.5);
      global.triviaAns = global.triviaAns || new Map();
      global.triviaAns.set(m.chat, decode(q.correct_answer));
      client.sendMessage(m.chat, { text: `❓ *${bi('TRIVIA')}* (${q.category})\n\n${decode(q.question)}\n\n${opts.map((o, i) => `${i + 1}. ${o}`).join('\n')}\n\nReply *.answer <number or text>*` }, { quoted: m });
    },
  },
  {
    command: ['answer', 'ans'], description: 'Answer the current trivia question', category: 'games',
    handler: async (client, m, { text }) => {
      const correct = global.triviaAns && global.triviaAns.get(m.chat);
      if (!correct) return m.reply('No trivia question running. Start one: *.trivia*');
      const ok = String(text || '').trim().toLowerCase() === correct.toLowerCase();
      global.triviaAns.delete(m.chat);
      if (ok) coinReward(m.sender, 10);
      m.reply(ok ? `✅ Correct! The answer was *${correct}*. +10 coins` : `❌ Wrong! The answer was *${correct}*`);
    },
  },
  {
    command: ['riddle'], description: 'A riddle to solve', category: 'games',
    handler: async (client, m) => {
      const d = await get('https://riddles-api.vercel.app/random');
      m.reply(`🧩 *${bi('RIDDLE')}*\n\n${d.riddle}\n\n_Reply .riddle again for the answer to reveal in a new one, or think hard!_\n\n||${d.answer}||`);
    },
  },
  // ── word scramble ──
  {
    command: ['scramble'], description: 'Unscramble the word', category: 'games',
    handler: async (client, m) => {
      const word = pick(SCRAMBLE_WORDS);
      scramble.set(m.chat, { word });
      global.triviaAns = global.triviaAns || new Map();
      global.triviaAns.set(m.chat, word);
      client.sendMessage(m.chat, { text: `🔤 *${bi('WORD SCRAMBLE')}*\n\nUnscramble: *${shuffle(word).toUpperCase()}*\n\nReply *.answer word*` }, { quoted: m });
    },
  },
  // ── math quiz ──
  {
    command: ['mathquiz', 'quickmath'], description: 'Quick arithmetic challenge', category: 'games',
    handler: async (client, m) => {
      const a = rand(2, 50), b = rand(2, 50), op = pick(['+', '-', '×']);
      const ans = op === '+' ? a + b : op === '-' ? a - b : a * b;
      global.triviaAns = global.triviaAns || new Map();
      global.triviaAns.set(m.chat, String(ans));
      client.sendMessage(m.chat, { text: `➗ *${bi('QUICK MATH')}*\n\n${a} ${op} ${b} = ?\n\nReply *.answer <number>* — fastest correct wins coins!` }, { quoted: m });
    },
  },
  // ── quick fun ──
  {
    command: ['eightball', '8ball'], description: 'Ask the magic 8-ball', category: 'games',
    handler: async (client, m, { text }) => {
      if (!text) return m.reply('Ask a question: *.8ball will I win?*');
      const ans = pick(['Yes, definitely ✅', 'No way ❌', 'Ask again later 🔮', 'Without a doubt 💯', 'Very doubtful 🤨', 'Signs point to yes ✨', 'My sources say no 🙅']);
      m.reply(`🎱 *${text}*\n\n➜ ${ans}`);
    },
  },
  { command: ['dice', 'roll'], description: 'Roll a dice', category: 'games', handler: async (c, m) => m.reply(`🎲 You rolled a *${rand(1, 6)}*`) },
  { command: ['coinflip', 'flip', 'toss'], description: 'Flip a coin', category: 'games', handler: async (c, m) => m.reply(`🪙 It's *${pick(['Heads', 'Tails'])}*!`) },
  {
    command: ['rps'], description: 'Rock paper scissors (.rps rock)', category: 'games',
    handler: async (client, m, { text }) => {
      const choice = String(text || '').trim().toLowerCase();
      const opts = ['rock', 'paper', 'scissors'];
      if (!opts.includes(choice)) return m.reply('Usage: *.rps rock/paper/scissors*');
      const bot = pick(opts);
      const beats = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
      const result = choice === bot ? "It's a tie 🤝" : beats[choice] === bot ? 'You win! 🏆' : 'I win! 🤖';
      if (result.includes('You win')) coinReward(m.sender, 10);
      m.reply(`✊✋✌️ *${bi('ROCK PAPER SCISSORS')}*\n\nYou: ${choice}\nMe: ${bot}\n\n${result}`);
    },
  },
  {
    command: ['slots', 'slotmachine'], description: 'Spin the slot machine (bets coins)', category: 'games',
    handler: async (client, m, { text }) => {
      const bet = Math.max(10, parseInt(text) || 10);
      const u = wallet.user(m.sender);
      if (u.wallet < bet) return m.reply(`You only have 💰 ${u.wallet} coins.`);
      const icons = ['🍒', '🍋', '🍉', '⭐', '💎', '🔔'];
      const row = [pick(icons), pick(icons), pick(icons)];
      u.wallet -= bet;
      let win = 0;
      if (row[0] === row[1] && row[1] === row[2]) win = bet * 8;
      else if (row[0] === row[1] || row[1] === row[2] || row[0] === row[2]) win = bet * 2;
      u.wallet += win; wallet.markDirty();
      m.reply(`🎰 [ ${row.join(' | ')} ]\n\n${win ? `🎉 You won *${win}* coins!` : '😢 No match, you lost your bet.'}\n💰 Balance: ${u.wallet}`);
    },
  },
  { command: ['truth'], description: 'Random truth question', category: 'games', handler: async (c, m) => m.reply(`🤔 *Truth:* ${pick(['What is your biggest fear?', "What's a secret you've never told anyone?", 'Who was your first crush?', "What's the most embarrassing thing you've done?", 'What is one thing you regret?'])}`) },
  { command: ['dare'], description: 'Random dare challenge', category: 'games', handler: async (c, m) => m.reply(`😈 *Dare:* ${pick(['Send your last photo in your gallery.', 'Text your crush right now.', 'Do 10 push-ups and send proof.', 'Change your status for 1 hour.', 'Speak in rhymes for the next 3 messages.'])}`) },
  { command: ['wyr', 'wouldyourather'], description: 'Would you rather question', category: 'games', handler: async (c, m) => m.reply(`🤷 *Would you rather:* ${pick(['...be invisible or be able to fly?', '...have unlimited money or unlimited time?', '...always say what you think or never speak again?', '...live without music or without movies?'])}`) },
];
