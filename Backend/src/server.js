import { createApp } from './app.js';
import { env } from './config/env.js';
import { pool } from './config/db.js';
import { ensureDailyAutoBackup } from './modules/admin/backup.service.js';

const app = createApp();

const server = app.listen(env.PORT, () => {
  console.log(`OptiBoard Backend listening on http://localhost:${env.PORT}`);
  ensureDailyAutoBackup().catch((err) => {
    console.error('Initial auto-backup check skipped:', err.message);
  });
});

// Check daily auto-backup every 6 hours
const autoBackupInterval = setInterval(() => {
  ensureDailyAutoBackup().catch((err) => {
    console.error('Scheduled auto-backup error:', err.message);
  });
}, 6 * 60 * 60 * 1000);
autoBackupInterval.unref();

async function shutdown(signal) {
  console.log(`Received ${signal}, shutting down gracefully...`);
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
