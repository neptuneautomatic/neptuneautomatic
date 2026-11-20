const fs = require('fs');
const path = require('path');

const missing = JSON.parse(fs.readFileSync('scripts/audit_images_summary.json', 'utf8')).localMissing;
const missingPaths = missing.map(m => m.imgPath);

const targetDirs = ['app', 'components', 'data', 'lib'];
const exts = ['.ts', '.tsx', '.js', '.jsx', '.json'];

const whereReferenced = {};

function scanDir(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      scanDir(fullPath);
    } else if (exts.some(e => entry.name.endsWith(e))) {
      try {
        const content = fs.readFileSync(fullPath, 'utf8');
        for (const mp of missingPaths) {
          if (content.includes(mp)) {
            if (!whereReferenced[mp]) whereReferenced[mp] = [];
            whereReferenced[mp].push(fullPath);
          }
        }
      } catch (e) {}
    }
  }
}

for (const d of targetDirs) scanDir(d);

for (const mp of missingPaths) {
  console.log(mp, '-->', whereReferenced[mp]);
}
