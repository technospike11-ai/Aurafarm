
const mineflayer = require('mineflayer');

const CONFIG = {
  host: 'SpicySMP12.aternos.me',
  port: 44361,
  username: 'SpicyAFK',
  version: '26.1'
};

let bot = null;
let reconnectTimer = null;
let connecting = false;
let stopped = false;

function connect() {
  if (connecting || stopped) return;

  connecting = true;

  console.log('Connecting to SpicySMP...');

  try {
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
      console.log('Bot kicked:', reason);
    });

    bot.on('error', error => {
      console.log('Bot error:', error.message);
    });

    bot.once('end', reason => {
      connecting = false;
      console.log('Disconnected:', reason);

      if (stopped || reconnectTimer) return;

      console.log('Reconnecting in 10 seconds...');

      reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        connect();
      }, 10000);
    });

  } catch (error) {
    connecting = false;
    console.log('Connection error:', error.message);
  }
}

connect();
