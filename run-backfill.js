const { ensureDaysCached } = require('./services/historico');
const { DateTime } = require('luxon');

async function run() {
  try {
    const tz = 'Europe/Madrid';
    const dates = [];
    for (let i = 0; i < 365; i++) dates.push(DateTime.now().setZone(tz).minus({ days: i }).toISODate());
    console.log('Running backfill for', dates.length, 'days...');
    await ensureDaysCached(dates, 'peninsular');
    console.log('Backfill finished. Check data/historico-cache.json');
  } catch (err) {
    console.error('Backfill failed', err);
    process.exit(1);
  }
}

run();
