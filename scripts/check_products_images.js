const fs = require('fs');
const content = fs.readFileSync('data/productsData.ts', 'utf8');

const imageRegex = /(?:image|imageUrl|thumbnail|banner|heroImage|src)\s*:\s*['"`]([^'"`]+)['"`]/g;
const allImgRefs = new Set();
let match;
while ((match = imageRegex.exec(content)) !== null) {
  allImgRefs.add(match[1]);
}

console.log('Total product image refs:', allImgRefs.size);
const external = [];
const local = [];
for (const ref of allImgRefs) {
  if (ref.startsWith('http://') || ref.startsWith('https://')) {
    external.push(ref);
  } else {
    local.push(ref);
  }
}

console.log('External:', external.length, external);
console.log('Local sample (first 10):', local.slice(0, 10));

// Also check if any local images referenced in productsData.ts actually exist on disk in public/!
const missingLocal = [];
for (const ref of local) {
  // Strip query string if any
  const clean = ref.split('?')[0];
  const diskPath = 'public' + (clean.startsWith('/') ? clean : '/' + clean);
  if (!fs.existsSync(diskPath)) {
    missingLocal.push({ ref, diskPath });
  }
}
console.log('Missing local images in public/:', missingLocal.length);
if (missingLocal.length > 0) {
  console.log('Sample missing:', missingLocal.slice(0, 10));
}
