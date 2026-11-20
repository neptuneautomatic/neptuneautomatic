const fs = require('fs');
const content = fs.readFileSync('data/blogsData.ts', 'utf8');
const urls = [...content.matchAll(/https?:\/\/[^\s"'`<>]+/g)].map(m => m[0]);
console.log('URLs in blogsData.ts:', urls.length);
for (const u of urls) console.log(u);
