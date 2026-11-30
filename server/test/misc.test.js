import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { loadConfig } from '../src/config.js';
import { setup, call } from './helpers.js';

test('config menolak JWT_SECRET pendek dan DATABASE_URL kosong', () => {
  assert.throws(() => loadConfig({ JWT_SECRET: 'x'.repeat(40) }), /DATABASE_URL/);
  assert.throws(() => loadConfig({ DATABASE_URL: 'postgres://x', JWT_SECRET: 'pendek' }), /JWT_SECRET/);
  assert.throws(() => loadConfig({ DATABASE_URL: 'postgres://x', JWT_SECRET: 'x'.repeat(40), MAIL_MODE: 'smtp' }), /SMTP_HOST/);
  const ok = loadConfig({ DATABASE_URL: 'postgres://x', JWT_SECRET: 'x'.repeat(40) });
  assert.equal(ok.host, '127.0.0.1', 'default hanya mendengar localhost');
  assert.equal(ok.mail.mode, 'console');
  assert.equal(ok.requireEmailVerification, true);
});

test('rate limit login aktif: percobaan ke-21 dalam 15 menit → 429', async () => {
  const ctx = await setup({ RATE_LIMIT: 'true' });
  try {
    let last;
    for (let i = 0; i < 21; i++) {
      last = await call(ctx.app, 'POST', '/api/auth/login', { body: { login: 'x', password: 'salah-salah' } });
    }
    assert.equal(last.status, 429);
    assert.equal(last.body.error, 'rate_limited');
  } finally {
    await ctx.close();
  }
});

test('REQUIRE_EMAIL_VERIFICATION=false: register langsung memberi sesi', async () => {
  const ctx = await setup({ REQUIRE_EMAIL_VERIFICATION: 'false' });
  try {
    const r = await call(ctx.app, 'POST', '/api/auth/register', {
      body: { username: 'cepat', email: 'cepat@example.com', password: 'Kuat-Sekali-99', acceptTerms: true },
    });
    assert.equal(r.status, 201);
    assert.equal(r.body.needsVerification, false);
    assert.equal(r.body.user.emailVerified, true);
    assert.ok(r.body.session.accessToken);
    assert.equal(ctx.outbox.length, 0, 'tidak ada email verifikasi');
  } finally {
    await ctx.close();
  }
});

test('STATIC_DIR menyajikan game dari origin yang sama; /api tetap JSON', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'jr-static-'));
  writeFileSync(path.join(dir, 'index.html'), '<!doctype html><title>Juragan</title>');
  const ctx = await setup({ STATIC_DIR: dir });
  try {
    const page = await ctx.app.inject({ method: 'GET', url: '/' });
    assert.equal(page.statusCode, 200);
    assert.match(page.body, /Juragan/);
    const api = await call(ctx.app, 'GET', '/api/nope');
    assert.equal(api.body.error, 'not_found');
  } finally {
    await ctx.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('CORS hanya untuk origin yang diizinkan', async () => {
  const ctx = await setup({ CORS_ORIGINS: 'https://game.example' });
  try {
    const allowed = await ctx.app.inject({ method: 'GET', url: '/api/health', headers: { origin: 'https://game.example' } });
    assert.equal(allowed.headers['access-control-allow-origin'], 'https://game.example');
    const denied = await ctx.app.inject({ method: 'GET', url: '/api/health', headers: { origin: 'https://jahat.example' } });
    assert.equal(denied.headers['access-control-allow-origin'], undefined);
  } finally {
    await ctx.close();
  }
});
