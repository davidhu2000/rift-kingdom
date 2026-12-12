// Bundle a standalone offline game. FFmpeg is optional and reduces the download size.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename } from 'node:path';

const text = path => readFileSync(path, 'utf8');
const mime = { png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2', mp3: 'audio/mpeg' };
const licenses = readdirSync('assets/fonts')
  .filter(file => file.endsWith('LICENSE.txt'))
  .map(file => text('assets/fonts/' + file))
  .join('\n');

mkdirSync('dist/cache', { recursive: true });
const optimize = spawnSync('ffmpeg', ['-version']).status === 0;
function embed(path, ext) {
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
      if (output.status !== 0) return 'data:image/png;base64,' + readFileSync(path).toString('base64');
    }
    path = cached;
    ext = 'webp';
  }
  return 'data:' + mime[ext] + ';base64,' + readFileSync(path).toString('base64');
}
const html = text('index.html')
  .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, path) => '<style>' + text(path) + '</style>')
  .replace(/<script src="([^"]+)"><\/script>/g, (_, path) => '<script>\n' + text(path) + '\n</script>')
  .replace(/assets\/[\w/-]+\.(png|svg|woff2|mp3)/g, embed)
  .replace('</head>', () => '<!--\n' + licenses + '\n-->\n</head>');

writeFileSync('dist/Riftline.html', html);
console.log('Wrote dist/Riftline.html · ' + (Buffer.byteLength(html) / 1048576).toFixed(1) + ' MiB');
