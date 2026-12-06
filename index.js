const mineflayer = require('mineflayer');
const http = require('http');

const PORT = process.env.PORT || 3000;

http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('SpicyAFK Bot is Running!');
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
  version: '1.20.1',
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

function scheduleReconnect(reason) {
  if (isReconnecting) return;
  isReconnecting = true;
  console.log(`Reconnecting in 5s... (${reason})`);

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
  }, 5000);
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
    return true;
  } catch (e) {
    return false;
  }
}

async function breakAndPlace(bot) {
  try {
    const targetBlock = bot.blockAtCursor(4);
    if (!targetBlock || targetBlock.name === 'air' || targetBlock.name === 'bedrock') return;
    if (bot.canDigBlock(targetBlock)) {
      const belowBlock = bot.blockAt(targetBlock.position.offset(0, -1, 0));
      await bot.dig(targetBlock);
      await sleep(500);
      const placeItem = bot.inventory.items().find((i) =>
        ['dirt', 'cobblestone', 'stone', 'planks', 'netherrack', 'sand'].some((k) => i.name.includes(k))
      );
      if (placeItem && belowBlock && belowBlock.name !== 'air') {
        await bot.equip(placeItem, 'hand');
        await bot.placeBlock(belowBlock, { x: 0, y: 1, z: 0 });
      }
    }
  } catch (e) {}
}

function createBot() {
  console.log('Connecting to SpicySMP12.aternos.me:44361...');
  const bot = mineflayer.createBot(BOT_CONFIG);
  currentBot = bot;
  lastPacketTime = Date.now();

  bot._client.on('packet', () => {
    lastPacketTime = Date.now();
  });

  bot.once('spawn', () => {
    console.log('SpicyAFK spawned successfully!');
    lastPacketTime = Date.now();

    // Har 5 second mein packet bhejega taaki Timed out na ho
    keepAliveInterval = setInterval(() => {
      if (bot.entity) bot.swingArm('right');
    }, 5000);

    // 45 second tak koi response na aaye toh force reconnect
    watchdogInterval = setInterval(() => {
      if (Date.now() - lastPacketTime > 45000) {
        scheduleReconnect('Watchdog timeout');
      }
    }, 15000);

    setTimeout(() => {
      if (!bot.entity) return;

      actionInterval = setInterval(async () => {
        if (!bot.entity || isBusy) return;
        isBusy = true;
        try {
          if (await autoEat(bot)) { isBusy = false; return; }
          const action = Math.floor(Math.random() * 5);
          if (action === 0) {
            bot.setControlState('forward', true); await sleep(350); bot.setControlState('forward', false);
            await sleep(200);
            bot.setControlState('back', true); await sleep(350); bot.setControlState('back', false);
          } else if (action === 1) {
            bot.setControlState('left', true); await sleep(350); bot.setControlState('left', false);
            await sleep(200);
            bot.setControlState('right', true); await sleep(350); bot.setControlState('right', false);
          } else if (action === 2) {
            bot.setControlState('jump', true); await sleep(250); bot.setControlState('jump', false);
          } else if (action === 3) {
            await breakAndPlace(bot);
          } else {
            bot.look((Math.random() - 0.5) * Math.PI, 0, false);
          }
        } catch (e) {
          bot.clearControlStates();
        } finally {
          isBusy = false;
        }
      }, 10000);
    }, 5000);
  });

  bot.on('health', () => {
    if (bot.food < 18 && !isBusy) autoEat(bot);
  });
  bot.on('kicked', (r) => scheduleReconnect(`Kicked: ${r}`));
  bot.on('error', (e) => scheduleReconnect(`Error: ${e.message}`));
  bot.on('end', (r) => scheduleReconnect(`End: ${r}`));
}

createBot();
