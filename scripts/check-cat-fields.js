const fs = require('fs');
const content = fs.readFileSync('data/productsData.ts', 'utf8');
const start = content.indexOf('"categorySlug": "automatic-boom-barrier"');
const end = content.indexOf('"categorySlug": "', start + 50);
console.log(content.slice(start - 5, start + 1200));
