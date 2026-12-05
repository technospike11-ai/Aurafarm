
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
  console.log('Connecting to SpicySMP...');

  bot = mineflayer.createBot(CONFIG);

  bot.once('login', () => {
    connecting = false;
    console.log('SpicyAFK logged in!');
  });

  bot.once('spawn', () => {
    console.log('SpicyAFK spawned successfully!');
  });

  bot.on('death', () => {
    console.log('Bot died. Respawning...');
    bot.respawn();
  });

  bot.on('kicked', reason => {
    console.log('Kicked:', reason);
  });

  bot.on('end', reason => {
    connecting = false;
    console.log('Disconnected:', reason);

    if (stopped || reconnectTimer) return;

    console.log('Reconnecting in 10 seconds...');

    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      connect();
    }, 10000);
  });

  bot.on('error', err => {
    console.log('Bot error:', err.message);
  });
}

connect();
