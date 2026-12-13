// Backfill the historical cache (data/historico-cache.json, the seed bundled with the deploy).
// Run from the repo root: `node run-backfill.js [days]` (default 365). Loads .env for the provider URL.
require('dotenv').config();
const { ensureDaysCached } = require('./services/historico');
const { DateTime } = require('luxon');

// REE rejects long hourly ranges, and ensureDaysCached is budgeted for serverless requests,
// so ask for the missing window in chunks it can serve in one range call.
const CHUNK_DAYS = 28;

async function run() {
  try {
    const tz = 'Europe/Madrid';
    const totalDays = Number(process.argv[2]) || 365;
    const today = DateTime.now().setZone(tz).startOf('day');
    const dates = [];
    for (let i = totalDays - 1; i >= 0; i--) dates.push(today.minus({ days: i }).toISODate());
    console.log('Running backfill for', dates.length, 'days in chunks of', CHUNK_DAYS, '...');
    for (let start = 0; start < dates.length; start += CHUNK_DAYS) {
      await ensureDaysCached(dates.slice(start, start + CHUNK_DAYS), 'peninsular');
    }
    console.log('Backfill finished. Check data/historico-cache.json');
  } catch (err) {
    console.error('Backfill failed', err);
    process.exit(1);
  }
}

run();
