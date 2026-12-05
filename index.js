const mineflayer = require('mineflayer');

const CONFIG = {
  host: 'SpicySMP12.aternos.me',
  port: 44361,
  username: 'SpicyAFK',
  version: false
};

let bot;
let reconnectTimer = null;
let connecting = false;
let stopped = false;

function scheduleReconnect() {
  if (stopped || reconnectTimer) return;

  console.log('Reconnecting in 10 seconds...');

  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connect();
  }, 10000);
}

function connect() {
  if (connecting || stopped) return;

  connecting = true;
  console.log('Connecting to SpicySMP...');

  bot = mineflayer.createBot(CONFIG);

  bot.once('login', () => {
    connecting = false;
    console.log('SpicyAFK connected!');
  });

  bot.once('spawn', () => {
    console.log('SpicyAFK spawned!');
  });

  bot.on('death', () => {
    console.log('Bot died.');
    bot.respawn();
  });

  bot.on('kicked', reason => {
    console.log('Kicked:', reason);
  });

  bot.on('end', reason => {
    connecting = false;
    console.log('Disconnected:', reason);
    scheduleReconnect();
  });

  bot.on('error', err => {
    console.log('Error:', err.message);
  });
}

connect();
