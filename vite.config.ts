import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import crypto from 'node:crypto';

function pickSectorSymbol(industry: string): { symbol: string; sectorName: string } {
  const s = (industry || '').toLowerCase();
  if (/fin|bank|pay|insur|crypto|wealth|loan/.test(s)) return { symbol: 'XLF', sectorName: 'Financials ETF' };
  if (/health|med|bio|pharma|clinic|dental/.test(s)) return { symbol: 'XLV', sectorName: 'Healthcare ETF' };
  if (/food|coffee|beverage|retail|d2c|commerce|consumer|restaurant/.test(s)) {
    return { symbol: 'XLP', sectorName: 'Consumer Staples ETF' };
  }
  if (/energy|solar|climate|ev|clean|green/.test(s)) return { symbol: 'XLE', sectorName: 'Clean/Energy ETF' };
  if (/ai|saas|software|tech|cloud|cyber|data|edtech/.test(s)) return { symbol: 'XLK', sectorName: 'Technology ETF' };
  return { symbol: 'SPY', sectorName: 'S&P 500 Market Index' };
}

function getAesKey(env: Record<string, string>): Buffer {
  const secret =
    env.APP_ENCRYPTION_SECRET ||
    env.SUPABASE_SERVICE_ROLE_KEY ||
    env.BREVO_API_KEY ||
    'genesis-default-vault-key-change-me';
  return crypto.createHash('sha256').update(secret).digest();
}

function encryptAes256Gcm(plaintext: string, key: Buffer): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc_v1:${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

function decryptAes256Gcm(payload: string, key: Buffer): string {
  if (!payload || !payload.startsWith('enc_v1:')) return payload;
  const parts = payload.split(':');
  if (parts.length !== 4) return payload;
  const iv = Buffer.from(parts[1], 'base64');
  const tag = Buffer.from(parts[2], 'base64');
  const ciphertext = Buffer.from(parts[3], 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
}

async function readJsonBody(req: any): Promise<any> {
  return new Promise(resolve => {
    let raw = '';
    req.on('data', (chunk: any) => {
      raw += chunk;
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
  });
}

function attachGenesisMiddleware(middlewares: any, env: Record<string, string>) {
  const aesKey = getAesKey(env);

  // 1. AES-256-GCM Encryption & Decryption Routes for Personal Data & Private Chats
  middlewares.use('/api/crypto/encrypt', async (req: any, res: any) => {
    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.end(JSON.stringify({ error: 'Method not allowed' }));
      return;
    }
    const body = await readJsonBody(req);
    const items: Record<string, string> = body.fields || {};
    const encrypted: Record<string, string> = {};
    for (const [k, v] of Object.entries(items)) {
      encrypted[k] = typeof v === 'string' && v.length > 0 ? encryptAes256Gcm(v, aesKey) : '';
    }
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ encrypted }));
  });

  middlewares.use('/api/crypto/decrypt', async (req: any, res: any) => {
    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.end(JSON.stringify({ error: 'Method not allowed' }));
      return;
    }
    const body = await readJsonBody(req);
    const items: Record<string, string> = body.fields || {};
    const decrypted: Record<string, string> = {};
    for (const [k, v] of Object.entries(items)) {
      try {
        decrypted[k] = typeof v === 'string' && v.length > 0 ? decryptAes256Gcm(v, aesKey) : '';
      } catch {
        decrypted[k] = '';
      }
    }
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ decrypted }));
  });

  // 2. Storage-Only Supabase User Lookup, Credential Verify & Save (NO Supabase Auth)
  const supabaseRestBase = (env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
  const supabaseServiceKey = env.SUPABASE_SERVICE_ROLE_KEY || env.VITE_SUPABASE_ANON_KEY || '';

  middlewares.use('/api/auth/check-user', async (req: any, res: any) => {
    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.end(JSON.stringify({ error: 'Method not allowed' }));
      return;
    }
    const body = await readJsonBody(req);
    const email = String(body.email || '').trim().toLowerCase();

    res.setHeader('Content-Type', 'application/json');
    if (!email || !supabaseRestBase || !supabaseServiceKey) {
      res.end(JSON.stringify({ checkedRemote: false, exists: false }));
      return;
    }

    try {
      const restRes = await fetch(
        `${supabaseRestBase}/rest/v1/app_users?email=eq.${encodeURIComponent(email)}&select=id,email`,
        {
          headers: {
            apikey: supabaseServiceKey,
            Authorization: `Bearer ${supabaseServiceKey}`
          },
          signal: AbortSignal.timeout(4000)
        }
      );
      if (!restRes.ok) {
        res.end(JSON.stringify({ checkedRemote: false, exists: false }));
        return;
      }
      const rows = await restRes.json();
      const exists = Array.isArray(rows) && rows.length > 0;
      res.end(JSON.stringify({ checkedRemote: true, exists }));
    } catch {
      res.end(JSON.stringify({ checkedRemote: false, exists: false }));
    }
  });

  middlewares.use('/api/auth/storage-verify', async (req: any, res: any) => {
    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.end(JSON.stringify({ error: 'Method not allowed' }));
      return;
    }
    const body = await readJsonBody(req);
    const email = String(body.email || '').trim().toLowerCase();
    const passwordDigest = String(body.passwordDigest || '');

    res.setHeader('Content-Type', 'application/json');
    if (!email || !passwordDigest || !supabaseRestBase || !supabaseServiceKey) {
      res.end(JSON.stringify({ checkedRemote: false }));
      return;
    }

    try {
      const restRes = await fetch(
        `${supabaseRestBase}/rest/v1/app_users?email=eq.${encodeURIComponent(email)}&select=id,email,full_name,password_hash,created_at`,
        {
          headers: {
            apikey: supabaseServiceKey,
            Authorization: `Bearer ${supabaseServiceKey}`
          },
          signal: AbortSignal.timeout(4000)
        }
      );
      if (!restRes.ok) {
        res.end(JSON.stringify({ checkedRemote: false }));
        return;
      }
      const rows = await restRes.json();
      if (!Array.isArray(rows) || rows.length === 0) {
        res.end(JSON.stringify({ checkedRemote: true, found: false }));
        return;
      }
      const userRow = rows[0];
      const valid = userRow.password_hash === passwordDigest;
      res.end(
        JSON.stringify({
          checkedRemote: true,
          found: true,
          valid,
          user: valid
            ? {
                id: userRow.id,
                email: userRow.email,
                fullName: userRow.full_name,
                createdAt: userRow.created_at
              }
            : null
        })
      );
    } catch {
      res.end(JSON.stringify({ checkedRemote: false }));
    }
  });

  middlewares.use('/api/auth/storage-commit', async (req: any, res: any) => {
    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.end(JSON.stringify({ error: 'Method not allowed' }));
      return;
    }
    const body = await readJsonBody(req);
    res.setHeader('Content-Type', 'application/json');
    if (!body?.id || !body?.email || !supabaseRestBase || !supabaseServiceKey) {
      res.end(JSON.stringify({ stored: false }));
      return;
    }

    try {
      const userRes = await fetch(`${supabaseRestBase}/rest/v1/app_users`, {
        method: 'POST',
        headers: {
          apikey: supabaseServiceKey,
          Authorization: `Bearer ${supabaseServiceKey}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates'
        },
        body: JSON.stringify({
          id: body.id,
          email: String(body.email).toLowerCase().trim(),
          password_hash: body.passwordDigest || '',
          full_name: body.fullName || '',
          otp_verified: true,
          last_otp_verified_at: new Date().toISOString()
        }),
        signal: AbortSignal.timeout(4000)
      });
      res.end(JSON.stringify({ stored: userRes.ok }));
    } catch {
      res.end(JSON.stringify({ stored: false }));
    }
  });

  // 2B. Brevo Transactional Email & OTP Only Endpoint
  middlewares.use('/api/email/send', async (req: any, res: any) => {
    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.end(JSON.stringify({ error: 'Method not allowed' }));
      return;
    }
    const body = await readJsonBody(req);
    const apiKey = (env.BREVO_API_KEY || env.VITE_BREVO_API_KEY || '').trim();
    const senderEmail = (
      env.BREVO_SENDER_EMAIL ||
      env.VITE_BREVO_SENDER_EMAIL ||
      'sricharanpranav1@gmail.com'
    ).trim();

    res.setHeader('Content-Type', 'application/json');
    if (!apiKey.startsWith('xkeysib-')) {
      res.statusCode = 400;
      res.end(JSON.stringify({ success: false, error: 'BREVO_API_KEY missing in .env' }));
      return;
    }

    try {
      const brevoRes = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': apiKey,
          accept: 'application/json',
          'content-type': 'application/json'
        },
        body: JSON.stringify({
          sender: { name: body.senderName || 'Genesis AI Platform', email: senderEmail },
          to: [{ email: String(body.toEmail || '').trim(), name: body.toName || 'Founder' }],
          subject: body.subject || 'Genesis Notification',
          htmlContent: body.htmlContent || ''
        }),
        signal: AbortSignal.timeout(6500)
      });

      if (!brevoRes.ok) {
        const errText = await brevoRes.text();
        res.statusCode = brevoRes.status;
        res.end(JSON.stringify({ success: false, error: `Brevo error (${brevoRes.status}): ${errText}` }));
        return;
      }

      const data = await brevoRes.json();
      res.end(JSON.stringify({ success: true, messageId: data?.messageId }));
    } catch (err: any) {
      res.statusCode = 502;
      res.end(JSON.stringify({ success: false, error: err?.message || 'Brevo relay network error' }));
    }
  });

  // 3. Live Daily News, Macro (FRED), Sector Benchmarks (Alpha Vantage) & SerpAPI
  middlewares.use('/api/data/live-intel', async (req: any, res: any) => {
    const urlObj = new URL(req.url || '/', 'http://localhost');
    const industry = urlObj.searchParams.get('industry') || 'Startup Business';
    const location = urlObj.searchParams.get('location') || '';
    const customQuery = urlObj.searchParams.get('q') || `${industry} ${location}`.trim();

    const { symbol, sectorName } = pickSectorSymbol(industry);
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const [newsRes, fredRateRes, fredCpiRes, avRes, serpRes] = await Promise.allSettled([
      env.NEWS_API_KEY
        ? fetch(
            `https://newsapi.org/v2/everything?q=${encodeURIComponent(
              `${industry} ${location ? `AND ${location}` : ''} (risk OR regulation OR competition OR cost OR market)`.trim()
            )}&from=${sevenDaysAgo}&sortBy=publishedAt&pageSize=6&language=en&apiKey=${env.NEWS_API_KEY}`,
            { signal: AbortSignal.timeout(4500) }
          ).then(r => r.json())
        : Promise.resolve(null),

      env.FRED_API_KEY
        ? fetch(
            `https://api.stlouisfed.org/fred/series/observations?series_id=FEDFUNDS&api_key=${env.FRED_API_KEY}&file_type=json&sort_order=desc&limit=1`,
            { signal: AbortSignal.timeout(4500) }
          ).then(r => r.json())
        : Promise.resolve(null),

      env.FRED_API_KEY
        ? fetch(
            `https://api.stlouisfed.org/fred/series/observations?series_id=CPIAUCSL&api_key=${env.FRED_API_KEY}&file_type=json&sort_order=desc&limit=2`,
            { signal: AbortSignal.timeout(4500) }
          ).then(r => r.json())
        : Promise.resolve(null),

      env.ALPHA_VANTAGE_API_KEY
        ? fetch(
            `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${symbol}&apikey=${env.ALPHA_VANTAGE_API_KEY}`,
            { signal: AbortSignal.timeout(4500) }
          ).then(r => r.json())
        : Promise.resolve(null),

      env.SERPAPI_KEY
        ? fetch(
            `https://serpapi.com/search.json?q=${encodeURIComponent(customQuery)}&num=5&api_key=${env.SERPAPI_KEY}`,
            { signal: AbortSignal.timeout(4500) }
          ).then(r => r.json())
        : Promise.resolve(null)
    ]);

    const newsArticles =
      newsRes.status === 'fulfilled' && Array.isArray(newsRes.value?.articles)
        ? newsRes.value.articles.slice(0, 6).map((a: any) => ({
            title: a.title || 'Industry News',
            url: a.url || '',
            snippet: a.description || a.title || '',
            source: a.source?.name || 'NewsAPI',
            publishedAt: a.publishedAt ? String(a.publishedAt).split('T')[0] : ''
          }))
        : [];

    const fedObs = fredRateRes.status === 'fulfilled' ? fredRateRes.value?.observations?.[0] : null;
    const cpiObs = fredCpiRes.status === 'fulfilled' ? fredCpiRes.value?.observations?.[0] : null;
    const macro = fedObs
      ? {
          fedFundsRate: `${fedObs.value}%`,
          cpiIndex: cpiObs?.value || undefined,
          observationDate: fedObs.date || '',
          source: 'Federal Reserve (FRED)'
        }
      : null;

    const avQuote = avRes.status === 'fulfilled' ? avRes.value?.['Global Quote'] : null;
    const sectorBenchmark =
      avQuote && avQuote['05. price']
        ? {
            symbol,
            sectorName,
            price: `$${Number(avQuote['05. price']).toFixed(2)}`,
            changePercent: avQuote['10. change percent'] || '0.00%',
            source: 'Alpha Vantage'
          }
        : null;

    const serpOrganic =
      serpRes.status === 'fulfilled' && Array.isArray(serpRes.value?.organic_results)
        ? serpRes.value.organic_results.slice(0, 5).map((r: any) => ({
            title: r.title || 'Web Source',
            url: r.link || '',
            snippet: r.snippet || ''
          }))
        : [];

    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        ok: true,
        fetchedAt: new Date().toISOString(),
        providers: {
          news: newsArticles.length > 0,
          fred: Boolean(macro),
          alphaVantage: Boolean(sectorBenchmark),
          serpApi: serpOrganic.length > 0
        },
        newsArticles,
        macro,
        sectorBenchmark,
        serpOrganic
      })
    );
  });

  // 4. Razorpay Order Creation Endpoint
  middlewares.use('/api/razorpay/create-order', async (req: any, res: any) => {
    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.end(JSON.stringify({ error: 'Method not allowed' }));
      return;
    }

    const body = await readJsonBody(req);
    const keyId = env.RAZORPAY_KEY_ID || env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '';
    const keySecret = env.RAZORPAY_KEY_SECRET || '';

    if (!keyId || !keySecret) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Razorpay credentials not configured' }));
      return;
    }

    try {
      const amountSubunits = Math.max(100, Math.round((Number(body.amountInInr) || 999) * 100));
      const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${auth}`
        },
        body: JSON.stringify({
          amount: amountSubunits,
          currency: body.currency || 'INR',
          receipt: body.receipt || `genesis_${Date.now()}`,
          notes: body.notes || {}
        })
      });

      const data = await rzpRes.json();
      res.setHeader('Content-Type', 'application/json');
      if (!rzpRes.ok) {
        res.statusCode = rzpRes.status;
        res.end(JSON.stringify({ error: data?.error?.description || 'Failed to create Razorpay order' }));
        return;
      }

      res.end(
        JSON.stringify({
          orderId: data.id,
          amount: data.amount,
          currency: data.currency,
          keyId
        })
      );
    } catch (err: any) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: err?.message || 'Razorpay network failure' }));
    }
  });

  // 5. Neo4j Aura Knowledge Graph Sync Endpoint
  middlewares.use('/api/graph/sync', async (req: any, res: any) => {
    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.end(JSON.stringify({ error: 'Method not allowed' }));
      return;
    }

    const body = await readJsonBody(req);
    const uri = env.NEO4J_URI || '';
    const user = env.NEO4J_USER || '';
    const password = env.NEO4J_PASSWORD || '';

    if (!uri || !user || !password) {
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ synced: false, reason: 'Neo4j not configured' }));
      return;
    }

    try {
      const host = uri.replace('neo4j+s://', 'https://').replace('bolt+s://', 'https://');
      const auth = Buffer.from(`${user}:${password}`).toString('base64');
      const statement = `
        MERGE (v:Venture { name: $ventureName })
        SET v.industry = $industry, v.location = $location, v.updatedAt = datetime()
        WITH v
        UNWIND $locations AS locName
          MERGE (l:Location { name: locName })
          MERGE (v)-[:TARGETS_LOCATION]->(l)
        WITH v
        UNWIND $peers AS peerName
          MERGE (p:Competitor { name: peerName })
          MERGE (v)-[:COMPETES_WITH]->(p)
        RETURN v.name AS syncedVenture
      `;

      const neoRes = await fetch(`${host}/db/neo4j/query/v2`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Basic ${auth}`
        },
        body: JSON.stringify({
          statement,
          parameters: {
            ventureName: body.ventureName || 'Untitled Venture',
            industry: body.industry || 'General',
            location: body.location || 'Global',
            locations: Array.isArray(body.locations) ? body.locations : [],
            peers: Array.isArray(body.peers) ? body.peers : []
          }
        }),
        signal: AbortSignal.timeout(4500)
      });

      res.setHeader('Content-Type', 'application/json');
      if (!neoRes.ok) {
        const txt = await neoRes.text();
        res.end(JSON.stringify({ synced: false, reason: `HTTP ${neoRes.status}: ${txt.slice(0, 120)}` }));
        return;
      }

      res.end(JSON.stringify({ synced: true }));
    } catch (err: any) {
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          synced: false,
          reason: err?.cause?.code || err?.message || 'Neo4j AuraDB unreachable/paused'
        })
      );
    }
  });
}

function genesisApiPlugin(env: Record<string, string>): Plugin {
  return {
    name: 'genesis-server-api',
    configureServer(server) {
      attachGenesisMiddleware(server.middlewares, env);
    },
    configurePreviewServer(server) {
      attachGenesisMiddleware(server.middlewares, env);
    }
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react(), genesisApiPlugin(env)],
    envPrefix: ['VITE_', 'BREVO_', 'SERPER_', 'TAVILY_', 'NEXT_PUBLIC_'],
    server: {
      port: 3000,
      host: true
    }
  };
});
