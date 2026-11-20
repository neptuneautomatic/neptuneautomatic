const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

const productsDataPath = path.join('data', 'productsData.ts');
let productsContent = fs.readFileSync(productsDataPath, 'utf8');

const targetDir = path.join('public', 'assets', 'docs');
if (!fs.existsSync(targetDir)) {
  fs.mkdirSync(targetDir, { recursive: true });
}

// Find all external pdf URLs
const pdfRegex = /https?:\/\/neptuneautomatic\.com\/wp-content\/uploads\/files\/[^\s"'`<>\\)]+?\.pdf/gi;
const urls = Array.from(new Set(productsContent.match(pdfRegex) || []));

console.log('Unique external PDF URLs to download from productsData.ts:', urls.length);

function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    if (fs.existsSync(dest) && fs.statSync(dest).size > 0) {
      return resolve({ url, dest, status: 'already_exists' });
    }

    const client = url.startsWith('https') ? https : http;
    const req = client.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        let redirectUrl = res.headers.location;
        if (!redirectUrl.startsWith('http')) {
          const parsed = new URL(url);
          redirectUrl = `${parsed.protocol}//${parsed.host}${redirectUrl}`;
        }
        return downloadFile(redirectUrl, dest).then(resolve).catch(reject);
      }

      if (res.statusCode !== 200) {
        return reject(new Error(`HTTP ${res.statusCode}: ${res.statusMessage}`));
      }

      const fileStream = fs.createWriteStream(dest);
      res.pipe(fileStream);
      fileStream.on('finish', () => {
        fileStream.close();
        resolve({ url, dest, status: 'downloaded', size: fs.statSync(dest).size });
      });
      fileStream.on('error', (err) => {
        fs.unlink(dest, () => {});
        reject(err);
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    req.setTimeout(20000, () => {
      req.destroy();
      reject(new Error('Timeout'));
    });
  });
}

async function run() {
  const mapping = {};
  const failed = [];

  for (const url of urls) {
    const filename = path.basename(new URL(url).pathname);
    const dest = path.join(targetDir, filename);
    const localWebPath = `/assets/docs/${filename}`;

    try {
      console.log(`Downloading: ${url} -> ${dest}`);
      const res = await downloadFile(url, dest);
      console.log(`  [OK] ${res.status} (${fs.statSync(dest).size} bytes)`);
      mapping[url] = localWebPath;
    } catch (err) {
      console.error(`  [FAILED] ${url}: ${err.message}`);
      failed.push({ url, error: err.message });
    }
  }

  console.log(`\nPDF Download summary: ${Object.keys(mapping).length} succeeded, ${failed.length} failed`);

  let replacedCount = 0;
  for (const [remoteUrl, localPath] of Object.entries(mapping)) {
    while (productsContent.includes(remoteUrl)) {
      productsContent = productsContent.replace(remoteUrl, localPath);
      replacedCount++;
    }
  }

  fs.writeFileSync(productsDataPath, productsContent, 'utf8');
  console.log(`Updated ${productsDataPath} with ${replacedCount} local PDF replacements!`);
}

run();
