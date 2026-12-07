const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const uploadDir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });
const allowed = new Map([
  ['image/jpeg', '.jpg'], ['image/png', '.png'], ['image/webp', '.webp']
]);

const storage = multer.diskStorage({
  destination: (_req, _file, done) => done(null, uploadDir),
  filename: (_req, file, done) => done(null, `${Date.now()}-${crypto.randomUUID()}${allowed.get(file.mimetype) || ''}`)
});

const imageUpload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, done) => {
    if (!allowed.has(file.mimetype)) return done(new Error('Choose a JPEG, PNG or WebP image.'));
    done(null, true);
  }
});

function removeUpload(filePath) {
  if (!filePath) return;
  const name = path.basename(filePath);
  fs.promises.unlink(path.join(uploadDir, name)).catch(() => {});
}

async function hasValidImageSignature(file) {
  const handle = await fs.promises.open(file.path, 'r');
  try {
    const buffer = Buffer.alloc(12);
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
    const data = buffer.subarray(0, bytesRead);
    if (file.mimetype === 'image/jpeg') return data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;
    if (file.mimetype === 'image/png') return data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    if (file.mimetype === 'image/webp') return data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP';
    return false;
  } finally { await handle.close(); }
}

module.exports = { imageUpload, removeUpload, hasValidImageSignature };
