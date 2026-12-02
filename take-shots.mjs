// Take the entry's screenshots with headless Chrome and convert them to JPEGs
// that fit the gate (long side 1280, short side >= 480, each <= 256 KiB).
// Usage: node take-shots.mjs [port]  — serves game/ itself on that port.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.argv[2] ?? '8091');
const shots = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8'));
const outDir = join(here, 'screenshots');
const tmpDir = join(here, '.shots-tmp');
mkdirSync(outDir, { recursive: true });
mkdirSync(tmpDir, { recursive: true });

// The Muse Browser build refuses to start headless here (it wants a Hatch
// WebGL policy), so screenshots use the plain Chromium headless shell from the
// Playwright cache instead.
const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell`;
const server = spawn(process.execPath, [join(here, 'serve.ts'), '--port', String(port)], {
  stdio: ['ignore', 'pipe', 'pipe'],
});
await new Promise((resolve) => server.stdout.once('data', resolve));

const convertPy = join(tmpDir, 'to-jpeg.py');
writeFileSync(
  convertPy,
  [
    'import sys',
    'from PIL import Image',
    'src, dst = sys.argv[1], sys.argv[2]',
    'img = Image.open(src).convert("RGB")',
    'img.save(dst, "JPEG", quality=82, optimize=True)',
    'print(dst)',
  ].join('\n'),
);

try {
  for (const shot of shots) {
    const png = join(tmpDir, `${shot.name}.png`);
    const url = `http://127.0.0.1:${port}/${shot.query}`;
    execFileSync(
      CHROME,
      [
        '--headless=new',
        '--disable-gpu',
        '--no-sandbox',
        '--hide-scrollbars',
        `--window-size=1280,800`,
        '--virtual-time-budget=6000',
        `--screenshot=${png}`,
        url,
      ],
      { stdio: 'inherit' },
    );
    const jpg = join(outDir, shot.name);
    execFileSync('python3', [convertPy, png, jpg], { stdio: 'inherit' });
    const size = statSync(jpg).size;
    const dims = execFileSync('python3', ['-c', `from PIL import Image; im=Image.open("${jpg}"); print(im.size)`], { encoding: 'utf8' }).trim();
    console.log(`${shot.name}: ${size} bytes, ${dims}${size > 262144 ? '  OVER 256 KiB!' : ''}`);
  }
} finally {
  server.kill();
  rmSync(tmpDir, { recursive: true, force: true });
}
console.log('done');
