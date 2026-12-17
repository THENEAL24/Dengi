import sharp from 'sharp';
import path from 'node:path';

const source = path.resolve(import.meta.dirname, '../assets/brand/dengi-mark.png');
const iconsDir = path.resolve(import.meta.dirname, '../public/icons');
const pngOptions = { palette: true, colours: 16, dither: 0, compressionLevel: 9 };

const icons = [
  { file: 'favicon.png', size: 32 },
  { file: 'dengi-mark-96.png', size: 96 },
  { file: 'apple-touch-icon.png', size: 180 },
  { file: 'icon-192.png', size: 192 },
  { file: 'icon-512.png', size: 512 },
];

await Promise.all(icons.map(({ file, size }) =>
  sharp(source).resize(size, size).png(pngOptions).toFile(path.join(iconsDir, file)),
));

// Leave extra room for launchers that crop to the maskable safe circle.
const inset = 16;
await sharp(source)
  .resize(512 - inset * 2, 512 - inset * 2)
  .extend({ top: inset, right: inset, bottom: inset, left: inset, extendWith: 'copy' })
  .png(pngOptions)
  .toFile(path.join(iconsDir, 'icon-maskable-512.png'));

console.log('Generated favicon, in-app mark and PWA icons.');
