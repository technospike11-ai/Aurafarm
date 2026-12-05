
const mineflayer = require('@wp2508/mineflayer');

const CONFIG = {
  host: 'SpicySMP12.aternos.me',
  port: 44361,
  username: 'SpicyAFK',
  version: '26.3'
};

const PASSWORD = process.env.BOT_PASSWORD;
const REGISTER = process.env.AUTHME_REGISTER === 'true';

const RECONNECT_DELAY = 30000;

let bot = null;
let reconnectTimer = null;
let stopping = false;
let authSent = false;
let reconnecting = false;

function log(...args) {
  console.log(new Date().toISOString(), ...args);
}

function clearReconnect() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
}

function authenticate() {
  if (!bot || !bot.entity || authSent || stopping) return;

  if (!PASSWORD) {
    log('[AUTH ERROR] BOT_PASSWORD is missing!');
    return;
  }

  authSent = true;

  setTimeout(() => {
    if (!bot || !bot.entity || stopping) return;

    try {
      if (REGISTER) {
        bot.chat(`/register ${PASSWORD} ${PASSWORD}`);
        log('[AUTH] Registration command sent!');
      } else {
        bot.chat(`/login ${PASSWORD}`);
        log('[AUTH] Login command sent!');
      }
    } catch (err) {
      authSent = false;
      log('[AUTH ERROR]', err.stack || err.message);
    }
  }, 3000);
}

function scheduleReconnect() {
  if (stopping || reconnectTimer) return;

  reconnecting = true;

  log('[RECONNECT] Trying again in 30 seconds...');

  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    createBot();
  }, RECONNECT_DELAY);
}

function createBot() {
  if (stopping || reconnecting && bot) return;

  clearReconnect();
  authSent = false;

  log('[CONNECT] Connecting to SpicySMP...');

  try {
    bot = mineflayer.createBot(CONFIG);
  } catch (err) {
    log('[CREATE ERROR]', err.stack || err.message);
    bot = null;
    scheduleReconnect();
    return;
  }

  bot.once('login', () => {
    log('[LOGIN] Minecraft connection established');
  });

  bot.once('spawn', () => {
    reconnecting = false;
    log('[SPAWN] SpicyAFK joined the world!');
    authenticate();
  });

  bot.on('messagestr', message => {
    const msg = String(message);
    log('[SERVER CHAT]', msg);

    const lower = msg.toLowerCase();

    if (
      lower.includes('successfully registered') ||
      lower.includes('registration successful')
    ) {
      log('[AUTH SUCCESS] Registration confirmed by server');
    }

    if (
      lower.includes('successfully logged in') ||
      lower.includes('login successful')
    ) {
      log('[AUTH SUCCESS] Login confirmed by server');
    }

    if (
      lower.includes('already registered') ||
      lower.includes('already logged in') ||
      lower.includes('incorrect password') ||
      lower.includes('password')
    ) {
      log('[AUTH NOTICE]', msg);
    }
  });

  bot.on('kicked', reason => {
    log('[KICKED]', JSON.stringify(reason));
  });

  bot.on('error', err => {
    log('[BOT ERROR]', err.stack || err.message);
  });

  bot.once('end', reason => {
    log('[DISCONNECTED]', reason || 'Connection ended');

    bot = null;
    authSent = false;
    reconnecting = false;

    scheduleReconnect();
  });

  bot.on('death', () => {
    log('[DEATH] SpicyAFK died');
  });
}

process.on('uncaughtException', err => {
  log('[FATAL ERROR]', err.stack || err.message);

  stopping = true;
  clearReconnect();

  try {
    if (bot) bot.quit('Fatal application error');
  } catch (_) {}

  setTimeout(() => process.exit(1), 1000);
});

process.on('unhandledRejection', reason => {
  log('[UNHANDLED REJECTION]', reason);
});

process.on('SIGTERM', () => {
  stopping = true;
  clearReconnect();

  if (bot) bot.quit('Service stopping');

  setTimeout(() => process.exit(0), 1000);
});

process.on('SIGINT', () => {
  stopping = true;
  clearReconnect();

  if (bot) bot.quit('Service stopped');

  setTimeout(() => process.exit(0), 1000);
});

log('[SYSTEM] SpicyAFK starting...');
createBot();
