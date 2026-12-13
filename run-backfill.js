// Backfill the historical cache (data/historico-cache.json, the seed bundled with the deploy).
// Run from the repo root: `node run-backfill.js [days]` (default 365). Loads .env for the provider URL.
// Writes to the service's CACHE_FILE (data/historico-cache.json unless HISTORICO_CACHE_FILE or VERCEL is set).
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
    let cache;
    for (let start = 0; start < dates.length; start += CHUNK_DAYS) {
      cache = await ensureDaysCached(dates.slice(start, start + CHUNK_DAYS), 'peninsular');
    }
    // ensureDaysCached only logs provider failures, so check the result explicitly.
    const zoneCache = (cache && cache.peninsular) || {};
    const missing = dates.filter(d => !(zoneCache[d] && Number.isFinite(zoneCache[d].media)));
    if (missing.length > 0) {
      console.error(`Backfill incomplete: ${missing.length} day(s) without data (${missing[0]} .. ${missing[missing.length - 1]}). ` +
        'Review _retry entries before committing the cache.');
      process.exit(1);
    }
    console.log(`Backfill complete: ${dates.length} days cached for peninsular (${dates[0]} .. ${dates[dates.length - 1]}).`);
  } catch (err) {
    console.error('Backfill failed', err);
    process.exit(1);
  }
}

run();
