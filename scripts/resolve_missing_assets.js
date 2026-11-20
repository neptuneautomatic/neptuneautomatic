const fs = require('fs');
const path = require('path');

const copies = [
  // Fallbacks & aliases
  { src: 'public/assets/images/products/boom-barrier.png', dest: 'public/assets/images/boom-barrier.png' },
  { src: 'public/assets/images/neptune-logo.png', dest: 'public/assets/images/logo.png' },
  { src: 'public/assets/images/neptune-logo.png', dest: 'public/assets/images/logo/logo.png' },
  { src: 'public/assets/images/slide1-integrated.jpg', dest: 'public/assets/images/banner.jpg' },
  { src: 'public/assets/images/blogs/sliding-gate.jpg', dest: 'public/assets/images/blog/blog-1.jpg' },
  { src: 'public/assets/images/products/1-1.jpg', dest: 'public/assets/images/products/product-1.jpg' },
  { src: 'public/assets/images/products/1-1.jpg', dest: 'public/assets/images/products/hero.jpg' },
  { src: 'public/assets/images/slide1-integrated.jpg', dest: 'public/assets/images/slide5-factory.webp' },
  { src: 'public/assets/images/products/pg-2048-1.png', dest: 'public/assets/images/slide2-turnstiles.webp' },
  { src: 'public/assets/images/slide8-road-blocker.jpg', dest: 'public/assets/images/slide5-road-blocker.webp' },
  { src: 'public/assets/images/slide2-boom-barrier.webp', dest: 'public/assets/images/slide1-boom-barriers.webp' },
  { src: 'public/assets/images/slide4-parking-management.webp', dest: 'public/assets/images/product-parking.png' },

  // Products with .webp extension matching base name
  { src: 'public/assets/images/products/strong-arm-barrier.png.webp', dest: 'public/assets/images/products/strong-arm-barrier.png' },
  { src: 'public/assets/images/products/photocell.jpg.webp', dest: 'public/assets/images/products/photocell.jpg' },
  { src: 'public/assets/images/products/loop-detector-1-1.png.webp', dest: 'public/assets/images/products/loop-detector-1-1.png' },
  { src: 'public/assets/images/products/untitled-design-7.png.webp', dest: 'public/assets/images/products/untitled-design-7.png' },
  { src: 'public/assets/images/products/untitled-design-8-1.png.webp', dest: 'public/assets/images/products/untitled-design-8-1.png' },
  { src: 'public/assets/images/products/untitled-design-10.png.webp', dest: 'public/assets/images/products/untitled-design-10.png' },
  { src: 'public/assets/images/products/neptune-faac-flashing-lights.png.webp', dest: 'public/assets/images/products/neptune-faac-flashing-lights.png' },
  { src: 'public/assets/images/products/flashing-light-1.png.webp', dest: 'public/assets/images/products/flashing-light-1.png' },
  { src: 'public/assets/images/products/electric-locks.png.webp', dest: 'public/assets/images/products/electric-locks.png' },
];

for (const { src, dest } of copies) {
  const destDir = path.dirname(dest);
  if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });

  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
    console.log(`Copied ${src} -> ${dest} (${fs.statSync(dest).size} bytes)`);
  } else {
    console.error(`Source not found: ${src}`);
  }
}
