// Konfigurasi dari environment. Gagal keras kalau nilai wajib tidak aman.

function bool(v, def) {
  if (v === undefined || v === '') return def;
  return ['1', 'true', 'yes', 'on'].includes(String(v).toLowerCase());
}

function int(v, def) {
  const n = Number.parseInt(v ?? '', 10);
  return Number.isFinite(n) ? n : def;
}

export function loadConfig(env = process.env) {
  const cfg = {
    host: env.HOST || '127.0.0.1',
    port: int(env.PORT, 8787),
    databaseUrl: env.DATABASE_URL || '',
    jwtSecret: env.JWT_SECRET || '',
    appUrl: (env.APP_URL || 'http://localhost:8787').replace(/\/$/, ''),
    corsOrigins: (env.CORS_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
    trustProxy: bool(env.TRUST_PROXY, false),
    requireEmailVerification: bool(env.REQUIRE_EMAIL_VERIFICATION, true),
    accessTtlSec: int(env.ACCESS_TOKEN_TTL_SEC, 15 * 60),
    refreshTtlDays: int(env.REFRESH_TOKEN_TTL_DAYS, 30),
    sessionRefreshTtlHours: int(env.SESSION_REFRESH_TTL_HOURS, 12),
    maxSaveBytes: int(env.MAX_SAVE_BYTES, 2 * 1024 * 1024),
    saveHistoryKeep: int(env.SAVE_HISTORY_KEEP, 20),
    staticDir: env.STATIC_DIR || '',
    logLevel: env.LOG_LEVEL || 'info',
    rateLimit: bool(env.RATE_LIMIT, true),
    mail: {
      // 'smtp' mengirim email sungguhan; 'console' hanya mencetak tautan ke log server (khusus pengembangan).
      mode: env.MAIL_MODE || (env.SMTP_HOST ? 'smtp' : 'console'),
      from: env.MAIL_FROM || 'Juragan Indonesia <no-reply@localhost>',
      smtp: {
        host: env.SMTP_HOST || '',
        port: int(env.SMTP_PORT, 587),
        secure: bool(env.SMTP_SECURE, false),
        user: env.SMTP_USER || '',
        pass: env.SMTP_PASS || '',
      },
    },
  };

  const problems = [];
  if (!cfg.databaseUrl) problems.push('DATABASE_URL wajib diisi');
  if (cfg.jwtSecret.length < 32) problems.push('JWT_SECRET minimal 32 karakter acak (contoh: openssl rand -hex 32)');
  if (!['smtp', 'console', 'memory'].includes(cfg.mail.mode)) problems.push('MAIL_MODE harus smtp, console, atau memory');
  if (cfg.mail.mode === 'smtp' && !cfg.mail.smtp.host) problems.push('MAIL_MODE=smtp butuh SMTP_HOST');
  if (problems.length) {
    const err = new Error('Konfigurasi tidak valid:\n- ' + problems.join('\n- '));
    err.code = 'CONFIG_INVALID';
    throw err;
  }
  return cfg;
}
