const mineflayer = require('@wp2508/mineflayer');

console.log('Mineflayer package loaded');

const bot = mineflayer.createBot({
  host: 'SpicySMP12.aternos.me',
  port: 44361,
  username: 'SpicyAFK',
  version: '26.3'
});

bot.on('login', () => {
  console.log('LOGIN SUCCESS');
  console.log('Negotiated version:', bot.version);
});

bot.on('spawn', () => {
  console.log('SPAWN SUCCESS');
});

bot.on('kicked', reason => {
  console.log('KICK REASON:', JSON.stringify(reason));
});

bot.on('error', err => {
  console.log('ERROR:', err.message);
});

bot.on('end', reason => {
  console.log('CONNECTION ENDED:', reason);
});
