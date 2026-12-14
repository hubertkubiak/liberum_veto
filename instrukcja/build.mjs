// Prints the rulebook page to "Liberum veto – instrukcja.pdf" with a local Chrome or Edge.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';

const BROWSERS = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
];
const browser = BROWSERS.find((p) => p && existsSync(p));
if (!browser) throw new Error('Chrome not found: set CHROME_PATH to the browser executable.');

const out = resolve(process.argv[2] ?? 'Liberum veto – instrukcja.pdf');
const profile = mkdtempSync(join(tmpdir(), 'instrukcja-'));
const server = await createServer({ server: { port: 5199, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
try {
  // spawn, not execFileSync: Vite has to keep serving while the browser loads the page.
  await new Promise((done, fail) => {
    const p = spawn(browser, [
      '--headless=new',
      '--disable-gpu',
      `--user-data-dir=${profile}`,
      '--no-pdf-header-footer',
      '--virtual-time-budget=15000',
      `--print-to-pdf=${out}`,
      `${server.resolvedUrls.local[0]}instrukcja/index.html`,
    ]);
    p.on('error', fail);
    p.on('exit', (code) => (code ? fail(new Error(`Browser exited with ${code}`)) : done()));
  });
  console.log(out);
} finally {
  await server.close();
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
