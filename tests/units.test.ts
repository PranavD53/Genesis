import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { escapeHtml, firstAmount, safeHttpUrl, pickSectorSymbol } from '../server/genesisApi';
import { createMemoryStores, withMissingSchemaFallback, type Stores } from '../server/stores';
import { createStaticHandler } from '../server/index';

describe('helpers', () => {
  it('firstAmount reads the first number in a price label', () => {
    expect(firstAmount('₹999 – ₹1,999 / mo')).toBe(999);
    expect(firstAmount('₹1,499 / session')).toBe(1499);
    expect(firstAmount('₹0 / mo')).toBe(0);
    expect(firstAmount('Custom')).toBe(0);
  });

  it('escapeHtml escapes all HTML-significant characters', () => {
    expect(escapeHtml(`<a href="x">&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
    expect(escapeHtml(undefined)).toBe('');
  });

  it('safeHttpUrl allows only http(s)', () => {
    expect(safeHttpUrl('https://example.com')).toBe('https://example.com/');
    expect(safeHttpUrl('javascript:alert(1)')).toBe('');
    expect(safeHttpUrl('not a url')).toBe('');
  });

  it('pickSectorSymbol maps industries to ETFs', () => {
    expect(pickSectorSymbol('B2B SaaS').symbol).toBe('XLK');
    expect(pickSectorSymbol('Fintech payments').symbol).toBe('XLF');
    expect(pickSectorSymbol('').symbol).toBe('SPY');
  });
});

describe('memory stores', () => {
  it('marks an order paid exactly once', async () => {
    const s = createMemoryStores();
    await s.putOrder({
      orderId: 'o1', userId: 'u1', kind: 'plan', itemId: 'Starter', label: 'x', amountInr: 999,
      ventureId: null, topic: null, status: 'created', paymentId: null, paidAt: null
    });
    expect(await s.markOrderPaid('o1', 'p1')).not.toBeNull();
    expect(await s.markOrderPaid('o1', 'p1')).toBeNull();
    expect((await s.latestPaidPlan('u1', 60_000))?.itemId).toBe('Starter');
    expect(await s.latestPaidPlan('u2', 60_000)).toBeNull();
  });

  it('expires codes', async () => {
    const s = createMemoryStores();
    await s.putOtp('a@b.c', { mode: 'signin', codeHash: 'h', expiresAt: Date.now() - 1, payload: {} });
    expect((await s.consumeOtp('a@b.c', 'h', 5)).status).toBe('expired');
    expect((await s.consumeOtp('a@b.c', 'h', 5)).status).toBe('missing');
  });

  it('counts rate-limit hits per window', async () => {
    const s = createMemoryStores();
    const hits = [];
    for (let i = 0; i < 3; i++) hits.push(await s.rateHit('k', 2, 60_000));
    expect(hits).toEqual([true, true, false]);
  });
});

describe('withMissingSchemaFallback', () => {
  const failing = (message: string): Stores =>
    new Proxy({} as Stores, { get: () => async () => { throw new Error(message); } });

  it('falls back when the migration has not been applied', async () => {
    const s = withMissingSchemaFallback(failing('Supabase 404: relation "auth_otps" does not exist'), createMemoryStores());
    expect(await s.rateHit('k', 1, 1000)).toBe(true);
  });

  it('surfaces other errors', async () => {
    const s = withMissingSchemaFallback(failing('Supabase 500: boom'), createMemoryStores());
    await expect(s.rateHit('k', 1, 1000)).rejects.toThrow('boom');
  });
});

describe('static file server', () => {
  let tmp: string;
  let base: string;
  let server: http.Server;

  beforeAll(async () => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'genesis-static-'));
    const dist = path.join(tmp, 'dist');
    fs.mkdirSync(path.join(dist, 'assets'), { recursive: true });
    fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html><title>app</title>');
    fs.writeFileSync(path.join(dist, 'assets', 'app-abc.js'), 'console.log("hi");'.repeat(50));
    fs.writeFileSync(path.join(tmp, 'secret.txt'), 'TOP SECRET');
    server = http.createServer(createStaticHandler(dist));
    await new Promise<void>(r => server.listen(0, '127.0.0.1', r));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    await new Promise<void>(r => server.close(() => r()));
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it('serves hashed assets as immutable and gzipped', async () => {
    const res = await fetch(`${base}/assets/app-abc.js`, { headers: { 'Accept-Encoding': 'gzip' } });
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toContain('immutable');
    expect(res.headers.get('content-encoding')).toBe('gzip');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(await res.text()).toContain('console.log');
  });

  it('falls back to index.html for client routes', async () => {
    const res = await fetch(`${base}/some/client/route`);
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-cache');
    expect(await res.text()).toContain('<title>app</title>');
  });

  it('404s missing assets instead of returning HTML', async () => {
    expect((await fetch(`${base}/assets/missing.js`)).status).toBe(404);
  });

  it('blocks path traversal', async () => {
    const res = await fetch(`${base}/..%2fsecret.txt`);
    expect(res.status).toBe(403);
    expect(await res.text()).not.toContain('TOP SECRET');
  });

  it('rejects non-GET methods', async () => {
    expect((await fetch(`${base}/`, { method: 'POST' })).status).toBe(405);
  });

  it('makes link-preview image URLs absolute when the public URL is set', async () => {
    const dist = path.join(tmp, 'dist-og');
    fs.mkdirSync(dist, { recursive: true });
    fs.writeFileSync(path.join(dist, 'index.html'), '<meta property="og:image" content="/og-image.png" />');
    const og = http.createServer(createStaticHandler(dist, { publicUrl: 'https://genesis.example/' }));
    await new Promise<void>(r => og.listen(0, '127.0.0.1', r));
    try {
      const url = `http://127.0.0.1:${(og.address() as AddressInfo).port}/venture/market?v=abc`;
      const plain = await fetch(url, { headers: { 'Accept-Encoding': 'identity' } });
      expect(await plain.text()).toContain('content="https://genesis.example/og-image.png"');
      const gz = await fetch(url, { headers: { 'Accept-Encoding': 'gzip' } });
      expect(gz.headers.get('content-encoding')).toBe('gzip');
      expect(await gz.text()).toContain('https://genesis.example/og-image.png');
    } finally {
      await new Promise<void>(r => og.close(() => r()));
    }
  });
});
