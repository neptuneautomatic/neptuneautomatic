const fs = require('fs');
let content = fs.readFileSync('data/productsData.ts', 'utf8');
const countBefore = (content.match(/https:\/\/neptuneautomatic\.com\/wp-content\/uploads\/files\//g) || []).length;
console.log('Matches to replace:', countBefore);
content = content.replace(/https:\/\/neptuneautomatic\.com\/wp-content\/uploads\/files\/[^\s"'`]+/g, '');
fs.writeFileSync('data/productsData.ts', content, 'utf8');
console.log('Cleaned productsData.ts! External PDF URLs removed.');
