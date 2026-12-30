import path from 'node:path';
import type { NextFunction, Request, RequestHandler, Response, Router } from 'express';

export const ALLOWED_ATTACHMENT_EXTENSIONS = new Set([
  '.pdf',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.ppt',
  '.pptx',
  '.odt',
  '.ods',
  '.txt',
  '.csv',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.zip',
  '.rar',
]);

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

export function wrapAsyncHandler(fn: RequestHandler): RequestHandler {
  // Preserve 4-argument Express error middleware signatures
  if (fn.length >= 4) return fn;
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = (fn as (...args: unknown[]) => unknown)(req, res, next);
      if (result && typeof (result as PromiseLike<unknown>).then === 'function') {
        Promise.resolve(result).catch(next);
      }
    } catch (err) {
      next(err);
    }
  };
}

export function wrapAsyncRouter(router: Router): Router {
  const methods = ['get', 'post', 'put', 'patch', 'delete'] as const;
  for (const method of methods) {
    const original = router[method].bind(router) as (...args: unknown[]) => Router;
    (router as unknown as Record<string, unknown>)[method] = (...args: unknown[]) => {
      const wrappedArgs = args.map((arg) => {
        if (typeof arg === 'function') {
          return wrapAsyncHandler(arg as RequestHandler);
        }
        if (Array.isArray(arg)) {
          return arg.map((item) => (typeof item === 'function' ? wrapAsyncHandler(item as RequestHandler) : item));
        }
        return arg;
      });
      return original(...wrappedArgs);
    };
  }
  return router;
}

const COMPRESSIBLE_STATIC_EXTS = new Set(['.js', '.mjs', '.css', '.svg', '.json', '.txt', '.html']);

export function getStaticCacheControl(relPath: string): string {
  const normalized = relPath.replace(/\\/g, '/').replace(/^\/+/, '');
  if (normalized === 'index.html' || normalized.endsWith('/index.html')) {
    return 'no-cache';
  }
  if (normalized.startsWith('assets/')) {
    return 'public, max-age=31536000, immutable';
  }
  return 'public, max-age=3600';
}

export function isCompressibleStaticPath(filePath: string): boolean {
  return COMPRESSIBLE_STATIC_EXTS.has(path.extname(filePath).toLowerCase());
}

export function normalizeHttpError(err: unknown): { status: number; error: string } {
  if (!err || typeof err !== 'object') {
    return { status: 500, error: 'Terjadi kesalahan internal pada server.' };
  }
  const e = err as { code?: string; status?: number; statusCode?: number; type?: string; message?: string };
  if (e.code === 'LIMIT_FILE_SIZE') {
    return { status: 413, error: 'Ukuran berkas melebihi batas maksimum yang diizinkan.' };
  }
  if (e.code === 'LIMIT_UNEXPECTED_FILE') {
    return { status: 400, error: 'Format field unggahan berkas tidak sesuai.' };
  }
  if (e.type === 'entity.parse.failed') {
    return { status: 400, error: 'Format data JSON tidak valid.' };
  }
  if (e.type === 'entity.too.large') {
    return { status: 413, error: 'Ukuran permintaan data terlalu besar.' };
  }
  const rawStatus = Number(e.status || e.statusCode || 500);
  const status = Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus <= 599 ? rawStatus : 500;
  if (status >= 500) {
    return { status, error: 'Terjadi kesalahan pada server. Silakan coba beberapa saat lagi.' };
  }
  return { status, error: e.message || 'Permintaan tidak dapat diproses.' };
}

export function validateOutgoingAttachment(file: { originalname?: string; size?: number } | undefined | null): {
  ok: boolean;
  error?: string;
  safeName?: string;
} {
  if (!file) {
    return { ok: false, error: 'Berkas lampiran wajib dipilih.' };
  }
  const rawName = String(file.originalname || '').trim();
  const baseName = path.basename(rawName).replace(/[^\w.\- ()[\]]+/g, '_').trim();
  if (!baseName) {
    return { ok: false, error: 'Nama berkas lampiran tidak valid.' };
  }
  const ext = path.extname(baseName).toLowerCase();
  if (!ext || !ALLOWED_ATTACHMENT_EXTENSIONS.has(ext)) {
    return {
      ok: false,
      error: `Format berkas "${ext || 'tanpa ekstensi'}" tidak didukung. Gunakan PDF, dokumen Office, gambar, TXT, CSV, atau ZIP.`,
    };
  }
  const size = Number(file.size || 0);
  if (size <= 0) {
    return { ok: false, error: 'Berkas lampiran kosong.' };
  }
  if (size > MAX_ATTACHMENT_BYTES) {
    return { ok: false, error: 'Ukuran berkas lampiran melebihi batas 10 MB.' };
  }
  return { ok: true, safeName: baseName };
}
