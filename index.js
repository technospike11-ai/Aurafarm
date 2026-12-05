
const mineflayer = require('@wp2508/mineflayer');

const CONFIG = {
  host: 'SpicySMP12.aternos.me',
  port: 44361,
  username: 'SpicyAFK',
  version: '26.3'
};

let bot;
let reconnectTimer = null;
let connecting = false;
let stopped = false;

function connect() {
  if (connecting || stopped) return;

  connecting = true;
  console.log('Connecting to SpicySMP 26.3...');

  try {
    bot = mineflayer.createBot(CONFIG);

    bot.once('login', () => {
      connecting = false;
      console.log('SpicyAFK logged in!');
      console.log('Minecraft version:', bot.version);
    });

    bot.once('spawn', () => {
      console.log('SpicyAFK spawned successfully!');
    });

    bot.on('death', () => {
      console.log('Bot died. Respawning...');
      bot.respawn();
    });

    bot.on('kicked', reason => {
      console.log('KICKED:', JSON.stringify(reason));
    });

    bot.on('error', err => {
      console.log('BOT ERROR:', err.message);
    });

    bot.once('end', reason => {
      connecting = false;
      console.log('Disconnected:', reason);

      if (stopped || reconnectTimer) return;

      console.log('Reconnect scheduled: 10 seconds');

      reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        connect();
      }, 10000);
    });

  } catch (err) {
    connecting = false;
    console.log('Connection error:', err.message);
  }
}

connect();

process.on('SIGINT', () => {
  stopped = true;
  clearTimeout(reconnectTimer);
  if (bot) bot.quit();
  process.exit(0);
});
