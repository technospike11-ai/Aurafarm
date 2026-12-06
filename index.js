const mineflayer = require('mineflayer');
const http = require('http');

const PORT = process.env.PORT || 3000;

// Railway container ko sleep hone se bachane ke liye HTTP server
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('SpicyAFK Bot (1.21.11) is Online!');
}).listen(PORT);

setInterval(() => {
  http.get(`http://localhost:${PORT}`, () => {}).on('error', () => {});
}, 4 * 60 * 1000);

process.on('uncaughtException', (err) => console.log('Uncaught:', err.message));
process.on('unhandledRejection', (err) => console.log('Rejection:', err));

const BOT_CONFIG = {
  host: 'SpicySMP12.aternos.me',
  port: 44361,
  username: 'SpicyAFK',
  version: '1.21.11',
  auth: 'offline',
  checkTimeoutInterval: 180 * 1000
};

let currentBot = null;
let actionInterval = null;
let keepAliveInterval = null;
let watchdogInterval = null;
let isReconnecting = false;
let isBusy = false;
let lastPacketTime = Date.now();

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function scheduleReconnect(reason, delay = 15000) {
  if (isReconnecting) return;
  isReconnecting = true;
  console.log(`Reconnecting in ${delay / 1000}s... Reason: ${reason}`);

  clearInterval(actionInterval);
  clearInterval(keepAliveInterval);
  clearInterval(watchdogInterval);
  isBusy = false;

  if (currentBot) {
    try { currentBot.end(); } catch (e) {}
    currentBot = null;
  }

  setTimeout(() => {
    isReconnecting = false;
    createBot();
  }, delay);
}

async function autoEat(bot) {
  if (bot.food >= 18) return false;
  const foodItem = bot.inventory.items().find((i) =>
    ['bread', 'apple', 'cooked', 'steak', 'porkchop', 'chicken', 'mutton', 'carrot', 'potato', 'melon', 'berries']
      .some((k) => i.name.includes(k))
  );
  if (!foodItem) return false;

  try {
    await bot.equip(foodItem, 'hand');
    await bot.consume();
    console.log(`Ate ${foodItem.name}`);
    return true;
  } catch (e) {
    return false;
  }
}

function createBot() {
  console.log('Connecting to SpicySMP12.aternos.me:44361 on 1.21.11...');
  const bot = mineflayer.createBot(BOT_CONFIG);
  currentBot = bot;
  lastPacketTime = Date.now();

  // Invalid / NaN movement packets block karne ke liye guard
  const origWrite = bot._client.write.bind(bot._client);
  bot._client.write = (name, params) => {
    if (name === 'position' || name === 'position_look' || name === 'look') {
      if (
        (params.x !== undefined && !Number.isFinite(params.x)) ||
        (params.y !== undefined && !Number.isFinite(params.y)) ||
        (params.z !== undefined && !Number.isFinite(params.z)) ||
        (params.yaw !== undefined && !Number.isFinite(params.yaw)) ||
        (params.pitch !== undefined && !Number.isFinite(params.pitch))
      ) {
        return;
      }
    }
    return origWrite(name, params);
  };

  bot._client.on('packet', () => {
    lastPacketTime = Date.now();
  });

  bot.once('spawn', () => {
    console.log('SpicyAFK spawned successfully on 1.21.11!');
    lastPacketTime = Date.now();

    // 3 second baad God Mode on karega
    setTimeout(() => {
      if (bot.entity) bot.chat('/god');
    }, 3000);

    // Har 5 second mein keep-alive arm swing
    keepAliveInterval = setInterval(() => {
      if (bot.entity) bot.swingArm('right');
    }, 5000);

    // 60 second tak koi packet na aaye toh reconnect
    watchdogInterval = setInterval(() => {
      if (Date.now() - lastPacketTime > 60000) {
        scheduleReconnect('Watchdog timeout', 15000);
      }
    }, 15000);

    // 5 second baad lightweight anti-AFK movements start honge
    setTimeout(() => {
      if (!bot.entity) return;

      actionInterval = setInterval(async () => {
        if (!bot.entity || isBusy) return;
        isBusy = true;

        try {
          if (await autoEat(bot)) {
            isBusy = false;
            return;
          }

          const action = Math.floor(Math.random() * 4);

          if (action === 0) {
            bot.setControlState('forward', true);
            await sleep(300);
            bot.setControlState('forward', false);
            await sleep(150);
            bot.setControlState('back', true);
            await sleep(300);
            bot.setControlState('back', false);
          } else if (action === 1) {
            bot.setControlState('left', true);
            await sleep(300);
            bot.setControlState('left', false);
            await sleep(150);
            bot.setControlState('right', true);
            await sleep(300);
            bot.setControlState('right', false);
          } else if (action === 2) {
            bot.setControlState('jump', true);
            await sleep(250);
            bot.setControlState('jump', false);
          } else {
            const yaw = (Math.random() - 0.5) * Math.PI;
            bot.look(yaw, 0, false);
          }
        } catch (e) {
          bot.clearControlStates();
        } finally {
          isBusy = false;
        }
      }, 12000);
    }, 5000);
  });

  bot.on('health', () => {
    if (bot.food < 18 && !isBusy) autoEat(bot);
  });

  bot.on('death', () => {
    console.log('SpicyAFK died! Respawning...');
    setTimeout(() => {
      if (bot) bot.respawn();
    }, 1000);
  });

  bot.on('kicked', (reason) => {
    console.log('Kicked:', reason);
    scheduleReconnect('Kicked', 15000);
  });

  bot.on('error', (err) => {
    console.log('Bot Error:', err.message);
    scheduleReconnect(err.message, 15000);
  });

  bot.on('end', (reason) => {
    scheduleReconnect(`End: ${reason}`, 15000);
  });
}

createBot();
