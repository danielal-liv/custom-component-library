// Runs the whole gallery on your own computer: a built-in database (no install needed),
// the site build, and the app server. See LOCAL-SETUP.md.
//
//   cd local && npm start
//
// Settings (all optional, as environment variables):
//   PORT=3000       where the gallery opens (http://localhost:3000)
//   DB_PORT=5433    the built-in database's port
//   REVIEW=1        show the team's review view (statuses, notes) instead of the public showcase
//   SKIP_BUILD=1    reuse the last build instead of rebuilding the site first
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { userInfo } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import pg from 'pg';

const REPO = fileURLToPath(new URL('..', import.meta.url));
const DATA = fileURLToPath(new URL('./data', import.meta.url));
const { PORT = '3000', DB_PORT = '5433', REVIEW, SKIP_BUILD } = process.env;
const DATABASE_URL = `postgres://postgres@127.0.0.1:${DB_PORT}/postgres`;

const fail = (msg) => {
  console.error(`\n✗ ${msg}\n`);
  process.exit(1);
};

if (!existsSync(join(REPO, 'node_modules'))) fail('Install the main project first: run `npm install` in the repo folder (see LOCAL-SETUP.md).');

// 1. Build the site (the server shows site/dist)
if (!SKIP_BUILD || !existsSync(join(REPO, 'site/dist/index.html'))) {
  console.log(`Building the site (${REVIEW ? 'review' : 'public showcase'} view)…`);
  const build = spawnSync('npm', ['run', 'build'], {
    cwd: REPO,
    stdio: 'inherit',
    env: { ...process.env, VITE_PUBLIC: REVIEW ? '' : '1' },
  });
  if (build.status !== 0) fail('The site build failed (see the messages above).');
}

// 2. Start the built-in database; everything is kept in local/data
const db = await PGlite.create(DATA);
const dbServer = new PGLiteSocketServer({ db, port: Number(DB_PORT), host: '127.0.0.1', maxConnections: 10 });
try {
  await dbServer.start();
} catch (e) {
  fail(`Port ${DB_PORT} is busy (${e.code ?? e.message}). Another copy may already be running; close it, or start with DB_PORT=5434.`);
}

// 3. Start the app server, signed in locally as you (no Google sign-in needed on localhost)
const app = spawn(process.execPath, ['server/index.mjs'], {
  cwd: REPO,
  stdio: ['ignore', 'pipe', 'inherit'],
  env: { ...process.env, PORT, PUBLIC_URL: `http://localhost:${PORT}`, DATABASE_URL, DEV_USER_EMAIL: `${userInfo().username}@wix.com` },
});

const stop = async (code = 0) => {
  app.kill();
  await dbServer.stop().catch(() => {});
  await db.close().catch(() => {});
  process.exit(code);
};
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
app.on('exit', (code) => {
  if (code) console.error(`\n✗ The app server stopped (exit ${code}). If it says the address is in use, start with PORT=3001.`);
  stop(code ?? 0);
});

let ready = false;
app.stdout.on('data', async (chunk) => {
  process.stdout.write(chunk);
  if (ready || !String(chunk).includes('Listening')) return;
  ready = true;
  await loadSiteComponents();
  console.log(`\n✓ Gallery running at http://localhost:${PORT}  (press Ctrl+C to stop)\n`);
});

// On the first run, copy the site-made components (site-components/) into the database so the
// gallery shows everything the live site does. Later runs keep whatever you changed locally.
async function loadSiteComponents() {
  const client = new pg.Client({ connectionString: DATABASE_URL });
  await client.connect();
  try {
    const { rows } = await client.query('SELECT count(*)::int AS n FROM component_versions');
    if (rows[0].n > 0) return;
    const dir = join(REPO, 'site-components');
    if (!existsSync(dir)) return;
    const read = (p) => (existsSync(p) ? readFileSync(p, 'utf8') : null);
    let loaded = 0;
    await client.query('BEGIN');
    for (const d of readdirSync(dir, { withFileTypes: true })) {
      if (!d.isDirectory()) continue;
      const meta = JSON.parse(read(join(dir, d.name, 'meta.json')) ?? '{}');
      if (meta.archived_on_site) continue;
      await client.query(
        'INSERT INTO component_versions (component, tsx, css, preview, meta, author_email, author_name) VALUES ($1,$2,$3,$4,$5,$6,$7)',
        [d.name, read(join(dir, d.name, 'Component.tsx')), read(join(dir, d.name, 'Component.module.css')), read(join(dir, d.name, 'preview.tsx')), JSON.stringify(meta), 'repo-snapshot@local', 'Repo snapshot'],
      );
      loaded++;
    }
    await client.query('COMMIT');
    console.log(`Loaded ${loaded} site-made components into the local database.`);
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    console.error(`Could not load the site-made components: ${e.message}`);
  } finally {
    await client.end();
  }
}
