const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

const blogsDataPath = path.join('data', 'blogsData.ts');
let blogsContent = fs.readFileSync(blogsDataPath, 'utf8');

const targetDir = path.join('public', 'assets', 'images', 'blogs');
if (!fs.existsSync(targetDir)) {
  fs.mkdirSync(targetDir, { recursive: true });
}

// Find all external image URLs in blogsData.ts
const urlRegex = /https?:\/\/www\.neptuneautomatic\.com\/wp-content\/uploads\/[^\s"'`<>\\)]+?\.(?:png|jpg|jpeg|webp|svg|gif)/gi;
const urls = Array.from(new Set(blogsContent.match(urlRegex) || []));

console.log('Unique external image URLs to download from blogsData.ts:', urls.length);

function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    // If file already exists and is non-empty, resolve early
    if (fs.existsSync(dest) && fs.statSync(dest).size > 0) {
      return resolve({ url, dest, status: 'already_exists' });
    }

    const client = url.startsWith('https') ? https : http;
    const req = client.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8'
      }
    }, (res) => {
      // Handle redirects
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        let redirectUrl = res.headers.location;
        if (!redirectUrl.startsWith('http')) {
          const parsed = new URL(url);
          redirectUrl = `${parsed.protocol}//${parsed.host}${redirectUrl}`;
        }
        return downloadFile(redirectUrl, dest).then(resolve).catch(reject);
      }

      if (res.statusCode !== 200) {
        // Try fallback to .webp if jpg/png failed, or vice versa
        let fallbackUrl = null;
        if (url.endsWith('.png') || url.endsWith('.jpg')) {
          fallbackUrl = url + '.webp';
        } else if (url.endsWith('.webp')) {
          fallbackUrl = url.replace(/\.webp$/, '');
        }

        if (fallbackUrl && fallbackUrl !== url) {
          console.log(`HTTP ${res.statusCode} for ${url}, trying fallback: ${fallbackUrl}`);
          return downloadFile(fallbackUrl, dest).then(resolve).catch(reject);
        }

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

    req.setTimeout(15000, () => {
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
    const localWebPath = `/assets/images/blogs/${filename}`;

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

  console.log(`\nDownload summary: ${Object.keys(mapping).length} succeeded, ${failed.length} failed`);

  // Write mapping
  fs.writeFileSync('scripts/downloaded_images_mapping.json', JSON.stringify({ mapping, failed }, null, 2), 'utf8');

  // Replace URLs in blogsData.ts
  let replacedCount = 0;
  for (const [remoteUrl, localPath] of Object.entries(mapping)) {
    while (blogsContent.includes(remoteUrl)) {
      blogsContent = blogsContent.replace(remoteUrl, localPath);
      replacedCount++;
    }
  }

  // Also fix the malformed /assets/images/slide3-bollards.webp/eb6e7cffb45226de54ca126c4dc7d528.jpg
  if (blogsContent.includes('/assets/images/slide3-bollards.webp/eb6e7cffb45226de54ca126c4dc7d528.jpg')) {
    blogsContent = blogsContent.replace('/assets/images/slide3-bollards.webp/eb6e7cffb45226de54ca126c4dc7d528.jpg', '/assets/images/slide3-bollards.webp');
    replacedCount++;
  }

  fs.writeFileSync(blogsDataPath, blogsContent, 'utf8');
  console.log(`Updated ${blogsDataPath} with ${replacedCount} local replacements!`);
}

run();
