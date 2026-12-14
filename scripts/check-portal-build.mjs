import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('dist');
const allowedHosts = [
  'sdk.crazygames.com',
  'www.w3.org',
  'react.dev',
  'tailwindcss.com',
];

function walk(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(full));
    else files.push(full);
  }
  return files;
}

const failures = [];
if (!fs.existsSync(path.join(root, 'index.html'))) {
  failures.push('dist/index.html is missing');
}

const files = fs.existsSync(root) ? walk(root) : [];
if (files.length > 1500) failures.push(`file count ${files.length} exceeds 1500`);

const textExtensions = new Set(['.html', '.js', '.css', '.json', '.svg', '.txt']);
let bytes = 0;
for (const file of files) {
  bytes += fs.statSync(file).size;
  const rel = path.relative(root, file);
  if (!textExtensions.has(path.extname(file))) continue;
  if (path.basename(file).startsWith('OFL-')) continue;
  const text = fs.readFileSync(file, 'utf8');
  if (/\s(?:src|href)=["']\//.test(text)) {
    failures.push(`${rel} has a root-absolute asset URL`);
  }
  if (text.includes('/api/download-app') || text.includes('Download full app')) {
    failures.push(`${rel} still offers the app download`);
  }
  const urls = text.match(/https?:\/\/[^"'\\\s)]+/g) || [];
  for (const url of urls) {
    let host = '';
    try {
      host = new URL(url).host;
    } catch {
      failures.push(`${rel} has an unreadable URL ${url}`);
      continue;
    }
    if (!allowedHosts.includes(host)) {
      failures.push(`${rel} references external host ${host}`);
    }
  }
}

const limit = 50 * 1024 * 1024;
if (bytes > limit) failures.push(`dist is ${bytes} bytes, over the 50MB initial cap`);

if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}

console.log(`Portal build OK: ${files.length} files, ${(bytes / 1024 / 1024).toFixed(2)} MB`);
