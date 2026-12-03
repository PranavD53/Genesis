#!/usr/bin/env node
/**
 * Genesis Automated Multi-Database Migration Runner
 * Migrates:
 *   1. Supabase PostgreSQL Storage Schema (supabase/migrations/*.sql)
 *   2. Supabase Object Storage Bucket ('venture-artifacts')
 *   3. Neo4j AuraDB Graph Constraints (supabase/neo4j_migrations.cypher)
 */

import fs from 'node:fs';
import path from 'node:path';
import dns from 'node:dns/promises';
import { execSync, execFileSync } from 'node:child_process';

function loadEnvFile(envPath) {
  const env = { ...process.env };
  if (!fs.existsSync(envPath)) return env;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq > 0) {
      const k = trimmed.slice(0, eq).trim();
      const v = trimmed.slice(eq + 1).trim().replace(/^(['"])(.*)\\1$/, '$2');
      if (!(k in process.env)) env[k] = v;
    }
  }
  return env;
}

async function checkHostDns(hostname) {
  if (!hostname) return false;
  try {
    await dns.lookup(hostname);
    return true;
  } catch {
    return false;
  }
}

async function migrateSupabase(env, migrationsDir) {
  const supabaseUrl = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY || '';
  const databaseUrl = env.DATABASE_URL || env.SUPABASE_DB_URL || '';
  const accessToken = env.SUPABASE_ACCESS_TOKEN || '';

  const report = { database: 'Supabase PostgreSQL + Storage', status: 'pending', details: [] };

  if (!supabaseUrl && !databaseUrl) {
    report.status = 'skipped';
    report.details.push('Missing VITE_SUPABASE_URL and DATABASE_URL in .env');
    return report;
  }

  let supabaseHost = '';
  try {
    supabaseHost = supabaseUrl ? new URL(supabaseUrl).hostname : new URL(databaseUrl).hostname;
  } catch {
    supabaseHost = '';
  }

  const dnsOk = await checkHostDns(supabaseHost);
  if (!dnsOk) {
    report.status = 'blocked';
    report.details.push(`DNS resolution failed for "${supabaseHost}" (ENOTFOUND). Check project URL or unpause project.`);
    return report;
  }

  const sqlFiles = fs
    .readdirSync(migrationsDir)
    .filter(f => f.endsWith('.sql'))
    .sort();

  // Option A: Execute via Management API when SUPABASE_ACCESS_TOKEN is present
  const refMatch = supabaseHost.match(/^([a-z0-9]+)\.supabase\.co$/i);
  if (accessToken && refMatch) {
    const projectRef = refMatch[1];
    for (const file of sqlFiles) {
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      const res = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/database/query`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ query: sql })
      });
      if (!res.ok) {
        const err = await res.text();
        report.status = 'failed';
        report.details.push(`${file} failed via Management API (${res.status}): ${err}`);
        return report;
      }
      report.details.push(`Applied SQL migration via Management API: ${file}`);
    }
  } else if (databaseUrl) {
    // Option B: Execute via local psql client if DATABASE_URL is supplied
    try {
      execSync('psql --version', { stdio: 'ignore' });
      for (const file of sqlFiles) {
        const filePath = path.join(migrationsDir, file);
        execFileSync('psql', [databaseUrl, '-v', 'ON_ERROR_STOP=1', '-f', filePath], { stdio: 'pipe' });
        report.details.push(`Applied SQL migration via psql: ${file}`);
      }
    } catch (err) {
      report.status = 'needs_manual_sql';
      report.details.push(`Could not execute via psql (${err.message}). Run supabase/migrations/*.sql in SQL Editor.`);
    }
  } else {
    report.details.push(
      `No DATABASE_URL or SUPABASE_ACCESS_TOKEN set; skipping direct DDL push. Verifying REST tables & buckets instead...`
    );
  }

  // Provision Supabase Storage bucket ('venture-artifacts') via Storage REST API
  if (supabaseUrl && serviceKey) {
    try {
      const bucketRes = await fetch(`${supabaseUrl}/storage/v1/bucket`, {
        method: 'POST',
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          id: 'venture-artifacts',
          name: 'venture-artifacts',
          public: false,
          file_size_limit: 10485760,
          allowed_mime_types: ['application/pdf', 'application/json', 'text/markdown', 'text/plain']
        })
      });
      if (bucketRes.ok || bucketRes.status === 409) {
        report.details.push('Verified storage bucket: venture-artifacts');
      }
    } catch (err) {
      report.details.push(`Bucket check notice: ${err.message}`);
    }

    // Verify all core tables via PostgREST
    const requiredTables = [
      'app_users',
      'profiles',
      'organizations',
      'organization_members',
      'user_roles',
      'invitations',
      'audit_logs',
      'ventures',
      'venture_refinements',
      'cofounder_messages',
      'notifications',
      'bookings',
      'payments',
      'auth_otps',
      'payment_orders',
      'rate_limit_buckets',
      'venture_shares',
      'client_events'
    ];
    const missing = [];
    for (const tbl of requiredTables) {
      const r = await fetch(`${supabaseUrl}/rest/v1/${tbl}?limit=1`, {
        headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` }
      });
      if (r.status === 404 || r.status === 400 || r.status === 401 || r.status === 403) {
        missing.push(tbl);
      }
    }
    if (missing.length > 0) {
      report.status = 'needs_sql_apply';
      report.details.push(`Missing tables in Supabase: ${missing.join(', ')}. Execute supabase/schema.sql in SQL Editor.`);
    } else if (report.status === 'pending') {
      report.status = 'migrated';
      report.details.push(`All ${requiredTables.length} storage tables verified live.`);
    }
  }

  return report;
}

async function migrateNeo4j(env, cypherPath) {
  const uri = env.NEO4J_URI || '';
  const user = env.NEO4J_USERNAME || env.NEO4J_USER || '';
  const database = env.NEO4J_DATABASE || 'neo4j';
  const password = env.NEO4J_PASSWORD || '';
  const report = { database: 'Neo4j AuraDB Graph', status: 'pending', details: [] };

  if (!uri || !user || !password) {
    report.status = 'skipped';
    report.details.push('Missing NEO4J_URI, NEO4J_USERNAME, or NEO4J_PASSWORD in .env');
    return report;
  }

  const httpBase = uri.replace(/^(neo4j|bolt)(\+s|\+ssc)?:\/\//, 'https://').replace(/\/$/, '');
  let host = '';
  try {
    host = new URL(httpBase).hostname;
  } catch {
    host = '';
  }

  if (!(await checkHostDns(host))) {
    report.status = 'blocked';
    report.details.push(`DNS resolution failed for "${host}" (ENOTFOUND). Resume or update Neo4j AuraDB URI.`);
    return report;
  }

  const statements = fs
    .readFileSync(cypherPath, 'utf8')
    .split(';')
    .map(s => s.trim())
    .filter(Boolean);
  const auth = Buffer.from(`${user}:${password}`).toString('base64');

  for (const statement of statements) {
    const res = await fetch(`${httpBase}/db/${encodeURIComponent(database)}/query/v2`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Basic ${auth}`
      },
      body: JSON.stringify({ statement })
    });
    if (!res.ok) {
      const errText = await res.text();
      report.status = 'failed';
      report.details.push(`Cypher error (${res.status}): ${errText.slice(0, 140)}`);
      return report;
    }
    report.details.push(`Executed Cypher constraint: ${statement.slice(0, 65)}...`);
  }

  report.status = 'migrated';
  return report;
}

async function main() {
  const root = process.cwd();
  const env = loadEnvFile(path.join(root, '.env'));
  const supaReport = await migrateSupabase(env, path.join(root, 'supabase', 'migrations'));
  const neoReport = await migrateNeo4j(env, path.join(root, 'supabase', 'neo4j_migrations.cypher'));

  console.log('\n=== GENESIS DATABASE MIGRATION REPORT ===');
  for (const r of [supaReport, neoReport]) {
    console.log(`\n[${r.database}] Status: ${r.status.toUpperCase()}`);
    for (const d of r.details) {
      console.log(`  - ${d}`);
    }
  }
  console.log('\nLocal browser storage migration helper: automatic via migrateLocalDataToSupabase(userId) on login.\n');

  if (supaReport.status === 'failed' || neoReport.status === 'failed') {
    process.exit(1);
  }
}

main().catch(err => {
  console.error('Migration error:', err);
  process.exit(1);
});
