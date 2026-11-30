import { loadConfig } from './config.js';
import { createPool } from './db.js';
import { runMigrations } from './migrate.js';
import { buildApp } from './app.js';

let cfg;
try {
  cfg = loadConfig();
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

const pool = createPool(cfg.databaseUrl);
await runMigrations(pool, (m) => console.log(m));
const app = await buildApp(cfg, { pool });

if (app.mailer.mode === 'console') {
  app.log.warn('MAIL_MODE=console: email verifikasi/reset TIDAK dikirim, tautan hanya dicetak di log. Atur SMTP_* untuk produksi.');
}

const shutdown = async (signal) => {
  app.log.info(`${signal} diterima, mematikan server`);
  await app.close();
  await pool.end();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

await app.listen({ host: cfg.host, port: cfg.port });
