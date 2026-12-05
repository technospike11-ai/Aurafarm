
const mineflayer = require('@wp2508/mineflayer');

const CONFIG = {
  host: 'SpicySMP12.aternos.me',
  port: 44361,
  username: 'SpicyAFK',
  version: '26.3'
};

const PASSWORD = process.env.BOT_PASSWORD;
const REGISTER = process.env.AUTHME_REGISTER === 'true';

let bot = null;
let reconnectTimer = null;
let reconnectAttempts = 0;
let stopping = false;
let spawned = false;

const RECONNECT_DELAY = 20000;

function log(...args) {
  console.log(new Date().toISOString(), ...args);
}

function clearReconnect() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
}

function scheduleReconnect() {
  if (stopping || reconnectTimer) return;

  reconnectAttempts++;

  const delay = Math.min(
    RECONNECT_DELAY * reconnectAttempts,
    60000
  );

  log(`[RECONNECT] Next attempt in ${delay / 1000} seconds`);

  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    createBot();
  }, delay);
}

function createBot() {
  if (stopping) return;

  clearReconnect();
  spawned = false;

  log('[CONNECT] Connecting to SpicySMP...');

  try {
    bot = mineflayer.createBot({
      host: CONFIG.host,
      port: CONFIG.port,
      username: CONFIG.username,
      version: CONFIG.version
    });
  } catch (err) {
    log('[CREATE ERROR]', err.stack || err.message);
    scheduleReconnect();
    return;
  }

  bot.once('login', () => {
    log('[LOGIN] Minecraft login successful');
  });

  bot.once('spawn', () => {
    spawned = true;
    reconnectAttempts = 0;

    log(`[SPAWN] ${CONFIG.username} is online!`);

    if (!PASSWORD) {
      log('[AUTH WARNING] BOT_PASSWORD variable is missing!');
      return;
    }

    setTimeout(() => {
      if (!bot || !spawned || stopping) return;

      try {
        if (REGISTER) {
          bot.chat(`/register ${PASSWORD} ${PASSWORD}`);
        } else {
          bot.chat(`/login ${PASSWORD}`);
        }

        log('[AUTH] Authentication command sent');
      } catch (err) {
        log('[AUTH ERROR]', err.message);
      }
    }, 3000);
  });

  bot.on('kicked', reason => {
    log('[KICKED]', JSON.stringify(reason));
  });

  bot.on('error', err => {
    log('[BOT ERROR]', err.stack || err.message);
  });

  bot.once('end', reason => {
    spawned = false;
    bot = null;

    log('[DISCONNECTED]', reason || 'Connection ended');

    scheduleReconnect();
  });

  bot.on('death', () => {
    log('[DEATH] Bot died');
  });
}

// Fatal errors: log and stop instead of continuing
// with a potentially corrupted protocol connection.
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
  log('[SYSTEM] Shutdown requested');
  stopping = true;
  clearReconnect();

  if (bot) bot.quit('Service shutting down');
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
