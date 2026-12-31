import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const UPLOADS_DIR = process.env.VERCEL ? '/tmp/chathouse-data/uploads' : path.resolve(process.cwd(), 'data', 'uploads');

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
  'audio/webm': 'webm',
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/ogg': 'ogg',
  'audio/wav': 'wav',
  'audio/mp4': 'm4a',
  'application/pdf': 'pdf',
  'text/plain': 'txt',
  'application/zip': 'zip',
};

export function ensureUploadsDir() {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

export function getUploadFilePath(filename: string): string | null {
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) return null;
  const full = path.resolve(UPLOADS_DIR, filename);
  if (!full.startsWith(UPLOADS_DIR + path.sep)) return null;
  return full;
}

/**
 * Converts a base64 `data:` URL into a content-addressed file inside `data/uploads/`
 * and returns the fast cached URL `/api/uploads/<hash>.<ext>`.
 * Non-data URLs (http/https, /api/uploads/..., empty strings) are returned as-is.
 */
export function externalizeDataUrl(value: string | undefined | null, prefix = 'media'): string {
  if (!value || typeof value !== 'string' || !value.startsWith('data:')) {
    return value || '';
  }

  const match = value.match(/^data:([^;]+);base64,(.+)$/s);
  if (!match) return value;

  try {
    ensureUploadsDir();
    const mime = match[1].toLowerCase().trim();
    const rawBase64 = match[2];
    const buf = Buffer.from(rawBase64, 'base64');
    const hash = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 16);
    const ext = MIME_TO_EXT[mime] || mime.split('/')[1]?.replace(/[^a-z0-9]/g, '').slice(0, 6) || 'bin';
    const filename = `${prefix}_${hash}.${ext}`;
    const fullPath = path.join(UPLOADS_DIR, filename);

    if (!fs.existsSync(fullPath)) {
      fs.writeFileSync(fullPath, buf);
    }
    return `/api/uploads/${filename}`;
  } catch (err) {
    console.error('Failed to externalize data URL:', err);
    return value;
  }
}
