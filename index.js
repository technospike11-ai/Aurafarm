const mineflayer = require('mineflayer');
const http = require('http');

http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('SpicyAFK Bot is Online!');
}).listen(process.env.PORT || 3000);

process.on('uncaughtException', (err) => {
  console.log('Uncaught Exception:', err.message);
});
process.on('unhandledRejection', (err) => {
  console.log('Unhandled Rejection:', err);
});

const BOT_PASSWORD = 'SpicyAFK@123'; // 12 characters password

const BOT_CONFIG = {
  host: 'SpicySMP12.aternos.me',
  port: 44361,
  username: 'SpicyAFK',
  version: '1.20.1',
  auth: 'offline',
  checkTimeoutInterval: 60 * 1000
};

let actionInterval = null;
let isBusy = false;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Auto-Eat Function
async function autoEat(bot) {
  if (bot.food >= 18) return false;

  const foodItem = bot.inventory.items().find((item) =>
    item.name.includes('bread') ||
    item.name.includes('apple') ||
    item.name.includes('cooked') ||
    item.name.includes('steak') ||
    item.name.includes('porkchop') ||
    item.name.includes('chicken') ||
    item.name.includes('mutton') ||
    item.name.includes('carrot') ||
    item.name.includes('potato') ||
    item.name.includes('melon') ||
    item.name.includes('berries')
  );

  if (!foodItem) return false;

  try {
    await bot.equip(foodItem, 'hand');
    await bot.consume();
    console.log(`Ate ${foodItem.name}`);
    return true;
  } catch (err) {
    return false;
  }
}

// Block Break & Place Function
async function breakAndPlace(bot) {
  try {
    const targetBlock = bot.blockAtCursor(4);
    if (!targetBlock || targetBlock.name === 'air' || targetBlock.name === 'bedrock') return;

    if (bot.canDigBlock(targetBlock)) {
      const blockPos = targetBlock.position.clone();
      const belowBlock = bot.blockAt(blockPos.offset(0, -1, 0));

      await bot.dig(targetBlock);
      await sleep(500);

      const placeableItem = bot.inventory.items().find((item) =>
        item.name.includes('dirt') ||
        item.name.includes('cobblestone') ||
        item.name.includes('stone') ||
        item.name.includes('planks') ||
        item.name.includes('netherrack') ||
        item.name.includes('sand')
      );

      if (placeableItem && belowBlock && belowBlock.name !== 'air') {
        await bot.equip(placeableItem, 'hand');
        await bot.placeBlock(belowBlock, { x: 0, y: 1, z: 0 });
      }
    }
  } catch (err) {}
}

function createBot() {
  console.log('Connecting to SpicySMP12.aternos.me:44361...');
  const bot = mineflayer.createBot(BOT_CONFIG);

  // AuthMe ke server messages padh kar automatically register/login karega
  bot.on('messagestr', (message) => {
    const msg = message.toLowerCase();
    if (msg.includes('/register')) {
      bot.chat(`/register ${BOT_PASSWORD} ${BOT_PASSWORD}`);
    } else if (msg.includes('/login')) {
      bot.chat(`/login ${BOT_PASSWORD}`);
    }
  });

  bot.once('spawn', () => {
    console.log('SpicyAFK spawned successfully!');

    // Backup login command (2.5 second baad)
    setTimeout(() => {
      if (bot.entity) {
        bot.chat(`/login ${BOT_PASSWORD}`);
      }
    }, 2500);

    // Login complete hone ke baad (7 second par) movements start honge
    setTimeout(() => {
      if (!bot.entity) return;

      actionInterval = setInterval(async () => {
        if (!bot.entity || isBusy) return;
        isBusy = true;

        try {
          const ate = await autoEat(bot);
          if (ate) {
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
            const yaw = (Math.random() - 0.5) * Math.PI;
            bot.look(yaw, 0, false);
          }
        } catch (e) {
          bot.clearControlStates();
        } finally {
          isBusy = false;
        }
      }, 10000);
    }, 7000);
  });

  bot.on('health', () => {
    if (bot.food < 18 && !isBusy) {
      autoEat(bot);
    }
  });

  bot.on('kicked', (reason) => {
    console.log('Kicked from server:', reason);
  });

  bot.on('error', (err) => {
    console.log('Bot Error:', err.message);
  });

  bot.on('end', (reason) => {
    console.log(`Disconnected (${reason}). Reconnecting in 10 seconds...`);
    clearInterval(actionInterval);
    isBusy = false;
    setTimeout(createBot, 10000);
  });
}

createBot();
