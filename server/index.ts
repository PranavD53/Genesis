/**
 * Genesis production server: serves the built SPA from dist/ and mounts the API.
 *   npm run build && npm start
 * Configuration comes from process.env (and a .env file in the working directory, if present).
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import zlib from 'node:zlib';
import { createGenesisApi, startDailyJobs } from './genesisApi';

function loadEnv(): Record<string, string> {
  const env: Record<string, string> = {};
  const file = path.resolve(process.cwd(), '.env');
  if (fs.existsSync(file)) {
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
      if (m) env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
    }
  }
  // Real environment variables win over the .env file.
  for (const [k, v] of Object.entries(process.env)) if (v !== undefined) env[k] = v;
  return env;
}

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8'
};
const COMPRESSIBLE = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg', '.txt', '.map']);

const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cross-Origin-Opener-Policy': 'same-origin-allow-popups'
};

export function createStaticHandler(distDir: string, options: { publicUrl?: string } = {}) {
  const root = path.resolve(distDir);
  const indexFile = path.join(root, 'index.html');
  // Link-preview crawlers need absolute image URLs, so rewrite them once when the public URL is known.
  const publicUrl = (options.publicUrl || '').replace(/\/$/, '');
  let indexHtml: Buffer | null = null;
  const readIndex = (): Buffer => {
    if (indexHtml === null) {
      const html = fs.readFileSync(indexFile, 'utf8');
      indexHtml = Buffer.from(html.replace(/content="\/(og-image\.png)"/g, `content="${publicUrl}/$1"`), 'utf8');
    }
    return indexHtml;
  };

  return function serveStatic(req: http.IncomingMessage, res: http.ServerResponse) {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    let pathname: string;
    try {
      pathname = decodeURIComponent(new URL(req.url || '/', 'http://localhost').pathname);
    } catch {
      res.writeHead(400).end();
      return;
    }

    let file = path.resolve(root, '.' + pathname);
    // Never serve anything outside dist/ (path traversal).
    if (file !== root && !file.startsWith(root + path.sep)) {
      res.writeHead(403).end();
      return;
    }
    let isFallback = false;
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      // Unknown asset files are a real 404; everything else is a client-side route.
      if (path.extname(pathname)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');
        return;
      }
      file = indexFile;
      isFallback = true;
    }

    const ext = path.extname(file).toLowerCase();
    const headers: Record<string, string> = {
      ...SECURITY_HEADERS,
      'Content-Type': MIME[ext] || 'application/octet-stream',
      // Hashed build assets are immutable; the HTML shell must always be revalidated.
      'Cache-Control':
        !isFallback && pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
      Vary: 'Accept-Encoding'
    };

    const gzip = COMPRESSIBLE.has(ext) && /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''));
    if (gzip) headers['Content-Encoding'] = 'gzip';

    if (file === indexFile && publicUrl) {
      const body = readIndex();
      res.writeHead(200, headers);
      res.end(req.method === 'HEAD' ? undefined : gzip ? zlib.gzipSync(body) : body);
      return;
    }

    res.writeHead(200, headers);
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    const stream = fs.createReadStream(file);
    stream.on('error', () => res.destroy());
    (gzip ? stream.pipe(zlib.createGzip()) : stream).pipe(res);
  };
}

function main() {
  const env = loadEnv();
  const port = Number(env.PORT) || 3000;
  const host = env.HOST || '0.0.0.0';
  const distDir = path.resolve(process.cwd(), env.DIST_DIR || 'dist');
  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    console.error(`[genesis] ${distDir}/index.html not found - run "npm run build" first.`);
    process.exit(1);
  }

  const api = createGenesisApi(env);
  const stopJobs = startDailyJobs(api);
  const serveStatic = createStaticHandler(distDir, { publicUrl: env.APP_PUBLIC_URL });

  const server = http.createServer((req, res) => {
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.setHeader(k, v);
    api(req, res, err => {
      if (err) {
        console.error('[genesis] unhandled error', err);
        if (!res.headersSent) res.writeHead(500).end();
        return;
      }
      serveStatic(req, res);
    }).catch(err => {
      console.error('[genesis] unhandled error', err);
      if (!res.headersSent) res.writeHead(500).end();
    });
  });
  server.requestTimeout = 150_000; // AI generation can take up to ~2 minutes
  server.headersTimeout = 20_000;

  server.listen(port, host, () => console.log(`[genesis] listening on http://${host}:${port}`));

  const shutdown = (signal: string) => {
    console.log(`[genesis] ${signal} received, shutting down`);
    stopJobs();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

if (!process.env.VITEST) main();
