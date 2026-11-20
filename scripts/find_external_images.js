const fs = require('fs');
const path = require('path');

const exts = ['.ts', '.tsx', '.js', '.jsx', '.json', '.css'];
// Match any string enclosed in quotes or backticks or parens that starts with http(s)
const strRegex = /["'`](https?:\/\/[^"'`\s]+)["'`]/g;

const targetDirs = ['app', 'components', 'data', 'lib', 'public'];
const foundUrls = new Set();
const fileMatches = {};

const imageExts = ['.png', '.jpg', '.jpeg', '.webp', '.svg', '.gif', '.avif', '.ico'];

function isImageUrl(urlStr) {
  try {
    const parsed = new URL(urlStr);
    const pathname = parsed.pathname.toLowerCase();
    if (imageExts.some(ext => pathname.endsWith(ext))) return true;
    if (pathname.includes('/wp-content/uploads/')) return true;
    if (pathname.includes('/images/') || pathname.includes('/img/')) return true;
    if (parsed.hostname.includes('unsplash.com')) return true;
    if (parsed.hostname.includes('ytimg.com')) return true;
  } catch (e) {
    if (imageExts.some(ext => urlStr.toLowerCase().includes(ext))) return true;
  }
  return false;
}

function scanDir(dir) {
  if (!fs.existsSync(dir)) return;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      scanDir(fullPath);
    } else if (exts.some(e => entry.name.endsWith(e))) {
      try {
        const content = fs.readFileSync(fullPath, 'utf8');
        let match;
        while ((match = strRegex.exec(content)) !== null) {
          const u = match[1];
          if (isImageUrl(u)) {
            foundUrls.add(u);
            if (!fileMatches[u]) fileMatches[u] = [];
            if (!fileMatches[u].includes(fullPath)) fileMatches[u].push(fullPath);
          }
        }
      } catch (err) {}
    }
  }
}

for (const d of targetDirs) {
  scanDir(d);
}

console.log('Total image URLs found:', foundUrls.size);
const results = [];
for (const url of foundUrls) {
  results.push({ url, files: fileMatches[url] });
  console.log(url, '-->', fileMatches[url]);
}

fs.writeFileSync('scripts/external_images.json', JSON.stringify(results, null, 2), 'utf8');
