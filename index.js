const mineflayer = require('mineflayer');
const http = require('http');

const PORT = process.env.PORT || 3000;

// Railway container ko sleep hone se bachane ke liye web server
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('SpicyAFK Bot is Online & Protected!');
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
  version: '1.21.1', // 26.3 + ViaBackwards ke saath stable protocol
  auth: 'offline',
  checkTimeoutInterval: 180 * 1000,
  physicsEnabled: false // Spawn hone tak invalid move packet rokne ke liye
};

let currentBot = null;
let actionInterval = null;
let keepAliveInterval = null;
let watchdogInterval = null;
let isReconnecting = false;
let isBusy = false;
let lastPacketTime = Date.now();

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function scheduleReconnect(reason, delay = 65000) {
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

async function breakAndPlace(bot) {
  try {
    const targetBlock = bot.blockAtCursor(4);
    if (!targetBlock || targetBlock.name === 'air' || targetBlock.name === 'bedrock') return;

    if (bot.canDigBlock(targetBlock)) {
      const belowBlock = bot.blockAt(targetBlock.position.offset(0, -1, 0));
      await bot.dig(targetBlock);
      await sleep(500);

      const placeItem = bot.inventory.items().find((i) =>
        ['dirt', 'cobblestone', 'stone', 'planks', 'netherrack', 'sand']
          .some((k) => i.name.includes(k))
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

    // 2.5 second baad physics on hogi aur auto /god chalega
    setTimeout(() => {
      if (!bot.entity) return;
      bot.physicsEnabled = true;
      bot.chat('/god');
    }, 2500);

    // Har 5 second mein keep-alive arm swing
    keepAliveInterval = setInterval(() => {
      if (bot.entity) bot.swingArm('right');
    }, 5000);

    // 60 second tak koi response na aaye toh force reconnect
    watchdogInterval = setInterval(() => {
      if (Date.now() - lastPacketTime > 60000) {
        scheduleReconnect('Watchdog timeout', 10000);
      }
    }, 15000);

    // 6 second baad anti-AFK movements start honge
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

          const action = Math.floor(Math.random() * 5);

          if (action === 0) {
            bot.setControlState('forward', true);
            await sleep(350);
            bot.setControlState('forward', false);
            await sleep(200);
            bot.setControlState('back', true);
            await sleep(350);
            bot.setControlState('back', false);
          } else if (action === 1) {
            bot.setControlState('left', true);
            await sleep(350);
            bot.setControlState('left', false);
            await sleep(200);
            bot.setControlState('right', true);
            await sleep(350);
            bot.setControlState('right', false);
          } else if (action === 2) {
            bot.setControlState('jump', true);
            await sleep(250);
            bot.setControlState('jump', false);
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
    }, 6000);
  });

  bot.on('health', () => {
    if (bot.food < 18 && !isBusy) autoEat(bot);
  });

  // Agar bot kabhi mar jaye toh 1 second mein respawn hoga
  bot.on('death', () => {
    console.log('SpicyAFK died! Respawning...');
    setTimeout(() => {
      if (bot) bot.respawn();
    }, 1000);
  });

  bot.on('kicked', (reason) => {
    console.log('Kicked:', reason);
    scheduleReconnect('Kicked', 65000);
  });

  bot.on('error', (err) => {
    console.log('Bot Error:', err.message);
    scheduleReconnect(err.message, 65000);
  });

  bot.on('end', (reason) => {
    scheduleReconnect(`End: ${reason}`, 65000);
  });
}

createBot();
