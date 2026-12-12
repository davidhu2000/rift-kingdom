// Optional single-file download. Development and local play use index.html directly.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

const text = path => readFileSync(path, 'utf8');
const mime = { png: 'image/png', svg: 'image/svg+xml', woff2: 'font/woff2' };
const licenses = readdirSync('assets/fonts')
  .filter(file => file.endsWith('LICENSE.txt'))
  .map(file => text('assets/fonts/' + file))
  .join('\n');

const html = text('index.html')
  .replace(/<link rel="stylesheet" href="([^"]+)">/, (_, path) => '<style>' + text(path) + '</style>')
  .replace(/<script src="([^"]+)"><\/script>/g, (_, path) => '<script>\n' + text(path) + '\n</script>')
  .replace(
    /assets\/[\w/-]+\.(png|svg|woff2)/g,
    (path, ext) => 'data:' + mime[ext] + ';base64,' + readFileSync(path).toString('base64')
  )
  .replace('</head>', () => '<!--\n' + licenses + '\n-->\n</head>');

mkdirSync('dist', { recursive: true });
writeFileSync('dist/Riftline.html', html);
