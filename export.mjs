// Inline assets for offline play or keep them cacheable on static hosts with --web.
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename } from 'node:path';

const web = process.argv.includes('--web');
const outputFile = web ? 'dist/web/index.html' : 'dist/RiftKingdom.html';
const text = path => readFileSync(path, 'utf8');
const mime = { png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2', mp3: 'audio/mpeg' };
const licenses = readdirSync('assets/fonts')
  .filter(file => file.endsWith('LICENSE.txt'))
  .map(file => text('assets/fonts/' + file))
  .join('\n');

mkdirSync('dist/cache', { recursive: true });
if (web) {
  mkdirSync('dist/web/assets/fonts', { recursive: true });
  writeFileSync('dist/web/.nojekyll', '');
}
const optimize = spawnSync('ffmpeg', ['-version']).status === 0;
function asset(path, ext) {
  if (ext === 'png' && optimize) {
    const cached = 'dist/cache/' + basename(path, '.png') + '.webp';
    if (!existsSync(cached) || statSync(cached).mtimeMs < statSync(path).mtimeMs) {
      const output = spawnSync('ffmpeg', [
        '-hide_banner',
        '-loglevel',
        'error',
        '-y',
        '-i',
        path,
        '-c:v',
        'libwebp',
        '-q:v',
        '92',
        '-compression_level',
        '5',
        cached,
      ]);
      if (output.status !== 0) return publish(path, 'png');
    }
    path = cached;
    ext = 'webp';
  }
  return publish(path, ext);
}
function publish(path, ext) {
  if (!web) return 'data:' + mime[ext] + ';base64,' + readFileSync(path).toString('base64');
  const url = ext === 'webp' ? 'assets/' + basename(path) : path;
  copyFileSync(path, 'dist/web/' + url);
  // Prevent cached sprite sheets or voice clips from being paired with new coordinates.
  return url + '?v=' + createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 12);
}
let page = text('index.html');
if (web) page = page.replace('<html ', '<html data-static ').replace('preload="auto"', 'preload="metadata"');
const analytics = web ? '  <script defer src="https://davidhu.io/analytics.js"></script>\n' : '';
const source = page
  .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, path) => '<style>' + text(path) + '</style>')
  .replace(/<script src="([^"]+)"><\/script>/g, (_, path) => '<script>\n' + text(path) + '\n</script>')
  .replace(/assets\/[\w/-]+\.(png|svg|woff2|mp3)/g, asset)
  .replace('</head>', () => analytics + '<!--\n' + licenses + '\n-->\n</head>');

writeFileSync(outputFile, source);
console.log('Wrote ' + outputFile + ' · ' + (Buffer.byteLength(source) / 1048576).toFixed(1) + ' MiB');
