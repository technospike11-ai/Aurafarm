const mineflayer = require('mineflayer');
const http = require('http');

// Railway ko active rakhne ke liye dummy web server
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('SpicyAFK Bot is Online!');
}).listen(process.env.PORT || 3000);

// Tumhare SpicySMP server ki exact details
const BOT_CONFIG = {
  host: 'SpicySMP12.aternos.me',
  port: 44361,
  username: 'SpicyAFK',
  version: '1.20.4', // Agar server kisi aur version (e.g. 1.20.1 ya 1.21.1) par hai toh bas ise change karna
  auth: 'offline',
  checkTimeoutInterval: 60 * 1000
};

let actionInterval = null;
let chatInterval = null;
let isBusy = false;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Auto-Eat Function: Inventory se khana dhundh kar khayega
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
  } catch (err) {
    // Ignore errors so bot doesn't crash
  }
}

function createBot() {
  console.log('Connecting to SpicySMP12.aternos.me:44361...');
  const bot = mineflayer.createBot(BOT_CONFIG);

  bot.once('spawn', () => {
    console.log('SpicyAFK spawned successfully!');

    // Spawn ke 5 second baad human-like actions start honge
    setTimeout(() => {
      if (!bot.entity) return;

      bot.chat('best Minecraft server Spicy SMP');

      // Har 12 second mein random action (Move, Jump, Eat, Break/Place)
      actionInterval = setInterval(async () => {
        if (!bot.entity || isBusy) return;
        isBusy = true;

        try {
          const ate = await autoEat(bot);
          if (ate) {
            isBusy = false;
            return;
          }

          const action = Math.floor(Math.random() * 6);

          if (action === 0) {
            // Forward + Back
            bot.setControlState('forward', true);
            await sleep(400);
            bot.setControlState('forward', false);
            await sleep(200);
            bot.setControlState('back', true);
            await sleep(400);
            bot.setControlState('back', false);

          } else if (action === 1) {
            // Left + Right
            bot.setControlState('left', true);
            await sleep(400);
            bot.setControlState('left', false);
            await sleep(200);
            bot.setControlState('right', true);
            await sleep(400);
            bot.setControlState('right', false);

          } else if (action === 2) {
            // Jump + Head Look
            const yaw = (Math.random() - 0.5) * Math.PI;
            await bot.look(yaw, 0, true);
            bot.setControlState('jump', true);
            await sleep(300);
            bot.setControlState('jump', false);

          } else if (action === 3) {
            // Break & Place
            await breakAndPlace(bot);

          } else if (action === 4) {
            // Sneak + Hand Swing
            bot.setControlState('sneak', true);
            bot.swingArm('right');
            await sleep(500);
            bot.setControlState('sneak', false);

          } else {
            // Head Look around
            const yaw = (Math.random() - 0.5) * Math.PI * 2;
            const pitch = (Math.random() - 0.5) * 0.5;
            await bot.look(yaw, pitch, true);
          }

        } catch (e) {
          bot.clearControlStates();
        } finally {
          isBusy = false;
        }
      }, 12000);

      // Har 5 minute mein chat message
      chatInterval = setInterval(() => {
        if (bot.entity) {
          bot.chat('best Minecraft server Spicy SMP');
        }
      }, 5 * 60 * 1000);

    }, 5000);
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
    clearInterval(chatInterval);
    isBusy = false;
    setTimeout(createBot, 10000);
  });
}

createBot();
                                                       
