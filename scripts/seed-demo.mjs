#!/usr/bin/env node
/**
 * Seeds a demo organization with clients (projects), platforms (monitors),
 * alert channels and real incidents so the app can be demonstrated end to end.
 *
 * Incidents can't be created directly through the API — the backend opens them
 * when a monitor fails. So this script creates a few monitors that are designed
 * to fail, waits for the backend to detect the outages, then acknowledges one,
 * adds notes, and lets another recover so the demo shows every incident state.
 *
 * Usage (Node 18+): put SEED_EMAIL / SEED_PASSWORD in .env.seed.local, then
 *   npm run seed:demo
 * or pass them inline:
 *   SEED_EMAIL=you@company.com SEED_PASSWORD='your-password' node scripts/seed-demo.mjs
 *
 * Options:
 *   --reset        Delete the demo platforms and clients, then exit.
 *   --no-wait      Create everything but don't wait for incidents to open.
 *   --org "Name"   Use a different organization name (default: "Acme Demo").
 *
 * Environment:
 *   SEED_EMAIL, SEED_PASSWORD   A verified account to seed with (required).
 *   API_URL                      Defaults to https://uptime-tracker-api.onrender.com
 *
 * Safe to re-run: existing demo items (matched by name) are reused, not duplicated.
 */

import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Load credentials from `.env.seed.local` in the project root (git-ignored via
 * `*.local`), so `npm run seed:demo` works without typing them each time.
 * Values already set in the environment take precedence.
 */
const ENV_FILE = resolve(dirname(fileURLToPath(import.meta.url)), '..', '.env.seed.local');
if (existsSync(ENV_FILE)) {
  for (const line of readFileSync(ENV_FILE, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/i);
    if (!match || line.trim().startsWith('#')) continue;
    const [, key, raw] = match;
    const value = raw.replace(/^(['"])(.*)\1$/, '$2');
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

const API_URL = (process.env.API_URL || 'https://uptime-tracker-api.onrender.com').replace(/\/+$/, '');
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

const ORG_NAME = option('--org', 'Acme Demo');
const RESET = flag('--reset');
const WAIT = !flag('--no-wait');
const INCIDENT_WAIT_MS = 4 * 60_000;

/* ------------------------------- Demo content ------------------------------- */

// `.invalid` is reserved (RFC 2606) and never resolves, so it is reliably "down".
const DOWN_HOST = 'https://status-demo.invalid';

const CLIENTS = ['Acme Storefront', 'Acme Internal Tools', 'Partner APIs'];

/**
 * role:
 *   healthy  — stays up
 *   outage   — stays down → an open incident (we acknowledge it and add a note)
 *   recovers — goes down, then we point it at a healthy URL → a resolved incident
 */
const MONITORS = [
  { name: 'Marketing website', client: 'Acme Storefront', target: 'https://example.com', interval: 60, role: 'healthy' },
  { name: 'Product catalog API', client: 'Acme Storefront', target: 'https://httpbin.org/json', interval: 60, role: 'healthy' },
  {
    name: 'Checkout service',
    client: 'Acme Storefront',
    target: `${DOWN_HOST}/checkout`,
    recoverTo: 'https://httpbin.org/status/200',
    interval: 30,
    role: 'recovers',
    note: 'DNS record for the checkout host was removed during a migration. Restored and verified.',
  },
  { name: 'Status page', client: 'Acme Internal Tools', target: 'https://www.githubstatus.com', interval: 300, role: 'healthy' },
  {
    name: 'Payments gateway',
    client: 'Partner APIs',
    target: 'https://httpbin.org/status/503',
    interval: 30,
    role: 'outage',
    note: 'Gateway is returning 503. Escalated to the payments partner; waiting on their status update.',
  },
  {
    name: 'Shipping rates API',
    client: 'Partner APIs',
    target: 'https://example.com',
    keyword: 'shipping-rates-ok',
    interval: 30,
    role: 'outage',
    note: 'Page loads but the expected content is missing — likely a bad deploy upstream.',
  },
  { name: 'Public GitHub API', client: null, target: 'https://api.github.com', interval: 120, role: 'healthy' },
];

/* --------------------------------- Helpers --------------------------------- */

const c = { dim: (s) => `\x1b[2m${s}\x1b[0m`, green: (s) => `\x1b[32m${s}\x1b[0m`, red: (s) => `\x1b[31m${s}\x1b[0m`, bold: (s) => `\x1b[1m${s}\x1b[0m` };
const log = (s = '') => console.log(s);
const step = (s) => log(`\n${c.bold(s)}`);
const ok = (s) => log(`  ${c.green('✓')} ${s}`);
const warn = (s) => log(`  ${c.red('!')} ${s}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let token = null;

const describeError = (status, payload) => {
  const err = payload?.error;
  if (err?.details?.length) return err.details.map((d) => `${d.field ?? ''} ${d.message}`.trim()).join('; ');
  return err?.message || payload?.detail || `HTTP ${status}`;
};

async function api(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let response;
  for (let attempt = 1; ; attempt++) {
    try {
      response = await fetch(`${API_URL}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(90_000), // the free Render instance can take ~1 min to wake up
      });
      break;
    } catch (e) {
      if (attempt >= 3) throw new Error(`Could not reach ${API_URL} (${e.message}).`);
      await sleep(3000);
    }
  }

  const text = await response.text();
  const payload = text ? JSON.parse(text) : null;
  if (!response.ok) {
    const error = new Error(`${method} ${path} failed: ${describeError(response.status, payload)}`);
    error.status = response.status;
    throw error;
  }
  return payload?.data ?? payload;
}

const q = (params) => '?' + new URLSearchParams(Object.entries(params).filter(([, v]) => v != null)).toString();

/* ---------------------------------- Steps ---------------------------------- */

async function signIn() {
  const email = process.env.SEED_EMAIL;
  const password = process.env.SEED_PASSWORD;
  if (!email || !password) {
    console.error(
      'Missing SEED_EMAIL / SEED_PASSWORD.\n\n' +
        'Create a file named .env.seed.local in the project root (it is git-ignored):\n' +
        '  SEED_EMAIL=you@company.com\n' +
        '  SEED_PASSWORD=your-password\n\n' +
        'Then run: npm run seed:demo',
    );
    process.exitCode = 1;
    return null;
  }
  step(`Signing in to ${API_URL} (may take a minute if the server is asleep)…`);
  const tokens = await api('/v1/auth/login', { method: 'POST', auth: false, body: { email, password } });
  token = tokens.access_token;
  const me = await api('/v1/auth/me');
  const user = me.user ?? me;
  ok(`Signed in as ${user.full_name || user.email}`);
  return { email, user };
}

async function ensureOrganization() {
  step(`Organization "${ORG_NAME}"`);
  const orgs = await api('/v1/organizations');
  const existing = orgs.find((o) => o.name === ORG_NAME);
  if (existing) {
    ok(`Reusing existing organization (${existing.role})`);
    return existing;
  }
  const org = await api('/v1/organizations', { method: 'POST', body: { name: ORG_NAME } });
  ok('Created');
  return org;
}

async function ensureProjects(orgId) {
  step('Clients');
  const existing = await api(`/v1/projects${q({ organization_id: orgId })}`);
  const byName = new Map(existing.map((p) => [p.name, p]));
  for (const name of CLIENTS) {
    if (byName.has(name)) {
      ok(`${name} ${c.dim('(exists)')}`);
      continue;
    }
    byName.set(name, await api('/v1/projects', { method: 'POST', body: { organization_id: orgId, name } }));
    ok(`${name} ${c.dim('(created)')}`);
  }
  return byName;
}

async function ensureChannels(orgId, email) {
  step('Alert channels');
  let existing = [];
  try {
    existing = await api(`/v1/notification-channels${q({ organization_id: orgId })}`);
  } catch (e) {
    warn(`Skipped: ${e.message}`);
    return [];
  }
  const wanted = [
    // Webhook goes to a harmless echo endpoint so failing demo monitors don't spam anyone.
    { name: 'Ops webhook (demo)', type: 'webhook', config: { webhook_url: 'https://httpbin.org/post' }, attach: true },
    // Email channel is created for the UI but NOT attached to monitors, to avoid alert emails.
    { name: 'On-call email', type: 'email', config: { recipients: [email] }, attach: false },
  ];
  const result = [];
  for (const ch of wanted) {
    let channel = existing.find((e) => e.name === ch.name);
    if (channel) ok(`${ch.name} ${c.dim('(exists)')}`);
    else {
      try {
        channel = await api('/v1/notification-channels', {
          method: 'POST',
          body: { organization_id: orgId, name: ch.name, type: ch.type, config: ch.config },
        });
        ok(`${ch.name} ${c.dim('(created)')}`);
      } catch (e) {
        warn(`${ch.name}: ${e.message}`);
        continue;
      }
    }
    result.push({ ...channel, attach: ch.attach });
  }
  return result;
}

async function ensureMonitors(orgId, projects, channels) {
  step('Platforms');
  const existing = await api(`/v1/monitors${q({ organization_id: orgId })}`);
  const byName = new Map(existing.map((m) => [m.name, m]));
  const channelIds = channels.filter((ch) => ch.attach).map((ch) => ch.id);
  const created = [];

  for (const spec of MONITORS) {
    let monitor = byName.get(spec.name);
    if (monitor) {
      const missing = channelIds.filter((id) => !(monitor.notification_channel_ids ?? []).includes(id));
      if (missing.length) {
        monitor = await api(`/v1/monitors/${monitor.id}`, {
          method: 'PATCH',
          body: { notification_channel_ids: [...(monitor.notification_channel_ids ?? []), ...missing] },
        });
        ok(`${spec.name} ${c.dim('(exists · alert channel attached)')}`);
      } else {
        ok(`${spec.name} ${c.dim('(exists)')}`);
      }
    } else {
      const failing = spec.role !== 'healthy';
      monitor = await api('/v1/monitors', {
        method: 'POST',
        body: {
          organization_id: orgId,
          project_id: spec.client ? projects.get(spec.client)?.id ?? null : null,
          name: spec.name,
          type: spec.target.startsWith('https://') ? 'https' : 'http',
          target: spec.target,
          method: 'GET',
          interval_seconds: spec.interval,
          timeout_seconds: 10,
          // Failing demo monitors skip retries so incidents open quickly.
          retries: failing ? 0 : 2,
          retry_interval_seconds: failing ? 5 : 30,
          accepted_status_codes: [200],
          expected_keyword: spec.keyword ?? null,
          notification_channel_ids: channelIds,
        },
      });
      ok(`${spec.name} ${c.dim(`(created · ${spec.role})`)}`);
    }
    created.push({ spec, monitor });
  }

  // Kick off an immediate check so data appears without waiting a full interval.
  await Promise.allSettled(created.map(({ monitor }) => api(`/v1/monitors/${monitor.id}/test`, { method: 'POST' })));
  return created;
}

async function waitForIncidents(orgId, monitors) {
  const failing = monitors.filter(({ spec }) => spec.role !== 'healthy');
  step(`Waiting for the backend to detect ${failing.length} outages (up to ${INCIDENT_WAIT_MS / 60000} min)…`);
  const deadline = Date.now() + INCIDENT_WAIT_MS;
  const found = new Map();

  while (Date.now() < deadline && found.size < failing.length) {
    const incidents = await api(`/v1/incidents${q({ organization_id: orgId, limit: 100 })}`);
    for (const { spec, monitor } of failing) {
      if (found.has(monitor.id)) continue;
      const incident = incidents.find((i) => i.monitor_id === monitor.id && i.status !== 'resolved')
        ?? incidents.find((i) => i.monitor_id === monitor.id);
      if (incident) {
        found.set(monitor.id, { spec, monitor, incident });
        ok(`Incident opened for ${spec.name}: "${incident.title}"`);
      }
    }
    if (found.size < failing.length) {
      process.stdout.write(c.dim(`  … ${found.size}/${failing.length} detected, checking again in 15s\r`));
      await sleep(15_000);
    }
  }
  process.stdout.write(' '.repeat(60) + '\r');
  if (found.size < failing.length) {
    warn('Some outages were not detected yet. They will appear in the app once the scheduler runs their checks.');
  }
  return [...found.values()];
}

async function storyline(incidents) {
  step('Adding incident activity');
  for (const { spec, monitor, incident } of incidents) {
    try {
      if (incident.status === 'open') {
        await api(`/v1/incidents/${incident.id}/acknowledge`, { method: 'POST' });
        ok(`Acknowledged "${spec.name}"`);
      }
      if (spec.note) {
        await api(`/v1/incidents/${incident.id}/notes`, { method: 'POST', body: { note: spec.note } });
        ok(`Added a note to "${spec.name}"`);
      }
      if (spec.role === 'recovers' && spec.recoverTo) {
        await api(`/v1/monitors/${monitor.id}`, { method: 'PATCH', body: { target: spec.recoverTo } });
        await api(`/v1/monitors/${monitor.id}/test`, { method: 'POST' }).catch(() => {});
        ok(`Fixed "${spec.name}" — it will recover on its next check and the incident will resolve`);
      }
    } catch (e) {
      warn(`${spec.name}: ${e.message}`);
    }
  }
}

async function reset() {
  step(`Removing demo data from "${ORG_NAME}"`);
  const orgs = await api('/v1/organizations');
  const org = orgs.find((o) => o.name === ORG_NAME);
  if (!org) return ok('Nothing to remove — organization not found.');

  const monitorNames = new Set(MONITORS.map((m) => m.name));
  for (const m of await api(`/v1/monitors${q({ organization_id: org.id })}`)) {
    if (!monitorNames.has(m.name)) continue;
    await api(`/v1/monitors/${m.id}`, { method: 'DELETE' });
    ok(`Deleted platform ${m.name}`);
  }
  for (const p of await api(`/v1/projects${q({ organization_id: org.id })}`)) {
    if (!CLIENTS.includes(p.name)) continue;
    await api(`/v1/projects/${p.id}`, { method: 'DELETE' });
    ok(`Deleted client ${p.name}`);
  }
  for (const ch of await api(`/v1/notification-channels${q({ organization_id: org.id })}`).catch(() => [])) {
    if (!['Ops webhook (demo)', 'On-call email'].includes(ch.name)) continue;
    await api(`/v1/notification-channels/${ch.id}`, { method: 'DELETE' });
    ok(`Deleted channel ${ch.name}`);
  }
  log(c.dim('\n  The organization itself is kept (the API has no delete-organization endpoint).'));
}

/* ----------------------------------- Main ----------------------------------- */

async function main() {
  const session = await signIn();
  if (!session) return;
  const { email } = session;
  if (RESET) return reset();

  const org = await ensureOrganization();
  const projects = await ensureProjects(org.id);
  const channels = await ensureChannels(org.id, email);
  const monitors = await ensureMonitors(org.id, projects, channels);

  if (WAIT) {
    const incidents = await waitForIncidents(org.id, monitors);
    await storyline(incidents);
  } else {
    log(c.dim('\n  Skipping incident wait (--no-wait). Outages will appear once checks run.'));
  }

  step('Done');
  log(`  Organization:  ${ORG_NAME}`);
  log(`  Clients:       ${CLIENTS.length}`);
  log(`  Platforms:     ${MONITORS.length} (${MONITORS.filter((m) => m.role === 'healthy').length} healthy, ${MONITORS.filter((m) => m.role !== 'healthy').length} with outages)`);
  log(`\n  Open the app, pick "${ORG_NAME}" in the sidebar, and start on the Overview page.`);
  log(c.dim('  Re-run any time; use --reset to remove the demo platforms and clients.'));
}

main().catch((e) => {
  console.error(`\n${c.red('Seeding failed:')} ${e.message}`);
  if (e.status === 401) console.error('Check SEED_EMAIL / SEED_PASSWORD, and that the account email is verified.');
  // exitCode (not exit()) lets open network handles close cleanly — avoids a libuv assertion on Windows.
  process.exitCode = 1;
});
