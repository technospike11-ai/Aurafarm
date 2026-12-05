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

    // Minecraft 26.3 movement packet workaround
    const originalWrite = bot._client.write.bind(bot._client);

    bot._client.write = (name, data) => {
      const result = originalWrite(name, data);

      if (
        ['position', 'position_look', 'look', 'flying'].includes(name)
      ) {
        try {
          originalWrite('tick_end', {});
        } catch (err) {
          console.log('Tick packet error:', err.message);
        }
      }

      return result;
    };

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

    bot.on('error', err => {
      console.log('Bot error:', err.message);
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

  } catch (err) {
    connecting = false;
    console.log('Connection failed:', err.message);
  }
}

connect();
