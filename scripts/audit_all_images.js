const fs = require('fs');
const path = require('path');

const targetDirs = ['app', 'components', 'data', 'lib'];
const exts = ['.ts', '.tsx', '.js', '.jsx', '.json'];

const allImagePaths = new Set();
const imgRegex = /(?:https?:\/\/[^\s"'`<>)]+?|\/[a-zA-Z0-9_\-\.\/]+?)\.(?:png|jpg|jpeg|webp|svg|gif|avif)(?:\?[^\s"'`<>)]*)?/gi;

function scanDir(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      scanDir(fullPath);
    } else if (exts.some(e => entry.name.endsWith(e))) {
      try {
        const content = fs.readFileSync(fullPath, 'utf8');
        let match;
        while ((match = imgRegex.exec(content)) !== null) {
          allImagePaths.add(match[0]);
        }
      } catch (e) {}
    }
  }
}

for (const d of targetDirs) {
  scanDir(d);
}

console.log('Total unique image paths/URLs referenced in code:', allImagePaths.size);

const externalUrls = [];
const localMissing = [];
const localFound = [];

for (const imgPath of allImagePaths) {
  if (imgPath.startsWith('http://') || imgPath.startsWith('https://')) {
    externalUrls.push(imgPath);
  } else {
    const cleanPath = imgPath.split('?')[0];
    const diskPath = path.join('public', cleanPath.startsWith('/') ? cleanPath.slice(1) : cleanPath);
    if (fs.existsSync(diskPath)) {
      localFound.push({ imgPath, diskPath });
    } else {
      localMissing.push({ imgPath, diskPath });
    }
  }
}

console.log('External URLs to download:', externalUrls.length);
console.log('Local images found on disk:', localFound.length);
console.log('Local images MISSING from public/:', localMissing.length);

fs.writeFileSync('scripts/audit_images_summary.json', JSON.stringify({
  externalUrls,
  localMissing,
  localFoundCount: localFound.length
}, null, 2), 'utf8');
