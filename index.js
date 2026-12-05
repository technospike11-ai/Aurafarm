
const mineflayer = require('mineflayer');

const config = {
  host: 'SpicySMP12.aternos.me',
  port: 44361,
  username: 'SpicyAFK',
  version: false
};

const botPassword = process.env.BOT_PASSWORD;

// Random Player Chats
const randomPhrases = [
  "sab log grind pe lag jao bhai",
  "kisi ko netherite mila kya?",
  "bhai mere paas bohot saara iron aa gaya",
  "saare bande grind karo jaldi level up hoga",
  "koi pvp karega spawn pe?",
  "kisi ko build me help chahiye?",
  "bhai diamond pickaxe craft kar raha hu",
  "base banate hain aao milke",
  "food khatam hone wala hai mera lol",
  "grind karte raho top base banana hai"
];

let bot;
let intervals = [];

function clearAllTimers() {
  intervals.forEach(timer => clearInterval(timer));
  intervals = [];
}

// Block Break Function
async function breakNearbyBlock() {
  try {
    const block = bot.findBlock({
      matching: block => {
        const safeTypes = [
          'grass_block', 'dirt', 'stone', 'cobblestone',
          'sand', 'gravel', 'oak_log', 'birch_log'
        ];
        return safeTypes.includes(block.name);
      },
      maxDistance: 3
    });

    if (block && bot.canDigBlock(block)) {
      await bot.lookAt(block.position.offset(0.5, 0.5, 0.5));
      bot.swingArm('right');
      await bot.dig(block);
      console.log(`[Action] Mined: ${block.name}`);
    }
  } catch (err) {
    console.log('Mining error:', err.message);
  }
}

function createBot() {
  clearAllTimers();

  bot = mineflayer.createBot({
    host: config.host,
    port: config.port,
    username: config.username,
    version: config.version
  });

  bot.once('spawn', () => {
    console.log(`[+] "${bot.username}" online ho chuka hai!`);

    // AuthMe login
    setTimeout(() => {
      if (!botPassword) {
        console.log('BOT_PASSWORD Railway variable missing!');
        return;
      }

      bot.chat(`/register ${botPassword} ${botPassword}`);
      bot.chat(`/login ${botPassword}`);
    }, 2500);

    // Server Chat
    intervals.push(setInterval(() => {
      bot.chat("best Minecraft server Spicy SMP");
    }, 5000));

    // Discord Chat
    intervals.push(setInterval(() => {
      bot.chat("JOIN OUR DISCORD DO /discord");
    }, 20000));

    // Random Chat
    intervals.push(setInterval(() => {
      const msg = randomPhrases[
        Math.floor(Math.random() * randomPhrases.length)
      ];
      bot.chat(msg);
    }, 35000));

    // RTP
    intervals.push(setInterval(() => {
      console.log('[Action] Executing /rtp...');
      bot.chat('/rtp');
    }, 10 * 60 * 1000));

    // Block Breaking
    intervals.push(setInterval(() => {
      breakNearbyBlock();
    }, 25000));

    // Look and swing
    intervals.push(setInterval(() => {
      const yaw = (Math.random() * Math.PI * 2) - Math.PI;
      const pitch = (Math.random() - 0.5) * 0.7;

      bot.look(yaw, pitch, false);
      bot.swingArm('right');
    }, 4500));
  });

  bot.on('death', () => {
    console.log('[!] Bot died.');
    clearAllTimers();
  });

  bot.on('end', reason => {
    console.log(`[-] Disconnected (${reason}). Reconnecting in 15 seconds...`);
    clearAllTimers();
    setTimeout(createBot, 15000);
  });

  bot.on('kicked', reason => {
    console.log('[-] Server Kick Reason:', JSON.stringify(reason));
  });

  bot.on('error', err => {
    console.log('[Error]', err.message);
  });
}

createBot();
