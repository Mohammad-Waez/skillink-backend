import { BadRequestException } from '@nestjs/common';
import type { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';
import { randomUUID } from 'crypto';
import { existsSync, mkdirSync } from 'fs';
import { open, unlink } from 'fs/promises';
import { diskStorage } from 'multer';
import { join } from 'path';

// خارج مجلد uploads العام: لا يُقدَّم كملفات static أبداً
export const DELIVERY_DIR = join(process.cwd(), 'storage', 'deliveries');
if (!existsSync(DELIVERY_DIR)) mkdirSync(DELIVERY_DIR, { recursive: true });

export const MAX_DELIVERY_BYTES = 10 * 1024 * 1024;

const EXT: Record<string, string> = {
  'application/pdf': '.pdf',
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'application/zip': '.zip',
  'application/x-zip-compressed': '.zip',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': '.pptx',
};

export const deliveryMulterOptions: MulterOptions = {
  storage: diskStorage({
    destination: DELIVERY_DIR,
    filename: (_req, file, cb) => cb(null, `${randomUUID()}${EXT[file.mimetype]}`),
  }),
  limits: { fileSize: MAX_DELIVERY_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (EXT[file.mimetype]) return cb(null, true);
    cb(
      new BadRequestException('Allowed files: PDF, PNG, JPG, WEBP, ZIP, DOCX, XLSX, PPTX'),
      false,
    );
  },
};

function signatureOk(mime: string, b: Buffer): boolean {
  switch (mime) {
    case 'application/pdf':
      return b.subarray(0, 5).toString('latin1') === '%PDF-';
    case 'image/png':
      return b
        .subarray(0, 8)
        .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    case 'image/jpeg':
      return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    case 'image/webp':
      return (
        b.subarray(0, 4).toString('latin1') === 'RIFF' &&
        b.subarray(8, 12).toString('latin1') === 'WEBP'
      );
    default: // zip والملفات المبنية عليه (docx, xlsx, pptx)
      return b[0] === 0x50 && b[1] === 0x4b && (b[2] === 0x03 || b[2] === 0x05);
  }
}

// يتأكد أن محتوى الملف يطابق نوعه المعلن، لا أن المتصفح قال ذلك فقط
export async function verifyDeliveryFile(file: Express.Multer.File) {
  const fh = await open(file.path, 'r');
  try {
    const buf = Buffer.alloc(12);
    await fh.read(buf, 0, 12, 0);
    if (!signatureOk(file.mimetype, buf)) {
      throw new BadRequestException('File content does not match its type');
    }
  } finally {
    await fh.close();
  }
}

// multer يقرأ الاسم كـ latin1، فنصلحه للأسماء العربية ونُنظّفه
export function cleanOriginalName(name: string): string {
  const decoded = Buffer.from(name, 'latin1').toString('utf8');
  const base = decoded.includes('\uFFFD') ? name : decoded;
  const cleaned = base.replace(/[\\/"\u0000-\u001f\u007f]/g, '_').trim();
  return (cleaned || 'delivery').slice(0, 120);
}

export const removeFile = (path: string) => unlink(path).catch(() => undefined);