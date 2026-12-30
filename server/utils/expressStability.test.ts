import assert from 'node:assert/strict';
import test from 'node:test';
import type { Request, RequestHandler, Response } from 'express';
import {
  getStaticCacheControl,
  isCompressibleStaticPath,
  MAX_ATTACHMENT_BYTES,
  normalizeHttpError,
  validateOutgoingAttachment,
  wrapAsyncHandler,
} from './expressStability.ts';

test('wrapAsyncHandler forwards rejected promise errors to next()', async () => {
  const boom = new Error('async boom');
  let captured: unknown = null;
  const wrapped = wrapAsyncHandler(async () => {
    throw boom;
  });

  await new Promise<void>((resolve) => {
    wrapped(
      {} as Request,
      {} as Response,
      ((err?: unknown) => {
        captured = err;
        resolve();
      }) as Parameters<RequestHandler>[2],
    );
  });

  assert.equal(captured, boom);
});

test('wrapAsyncHandler forwards synchronous throws to next()', () => {
  const syncBoom = new Error('sync boom');
  let captured: unknown = null;
  const wrapped = wrapAsyncHandler(() => {
    throw syncBoom;
  });

  wrapped(
    {} as Request,
    {} as Response,
    ((err?: unknown) => {
      captured = err;
    }) as Parameters<RequestHandler>[2],
  );

  assert.equal(captured, syncBoom);
});

test('getStaticCacheControl caches hashed assets immutably and never caches index.html', () => {
  assert.equal(getStaticCacheControl('index.html'), 'no-cache');
  assert.equal(getStaticCacheControl('/index.html'), 'no-cache');
  assert.equal(getStaticCacheControl('assets/index-abc123.js'), 'public, max-age=31536000, immutable');
  assert.equal(getStaticCacheControl('favicon.ico'), 'public, max-age=3600');
  assert.equal(isCompressibleStaticPath('/app/dist/assets/chunk.js'), true);
  assert.equal(isCompressibleStaticPath('/app/dist/assets/photo.jpg'), false);
});

test('normalizeHttpError maps multer and JSON errors without leaking stack traces', () => {
  assert.deepEqual(normalizeHttpError({ code: 'LIMIT_FILE_SIZE' }), {
    status: 413,
    error: 'Ukuran berkas melebihi batas maksimum yang diizinkan.',
  });
  assert.equal(normalizeHttpError({ type: 'entity.parse.failed' }).status, 400);
  const serverErr = normalizeHttpError(new Error('secret db password failed'));
  assert.equal(serverErr.status, 500);
  assert.equal(serverErr.error.includes('secret'), false);
});

test('validateOutgoingAttachment allows safe documents and rejects dangerous/oversized files', () => {
  assert.equal(validateOutgoingAttachment({ originalname: 'Lampiran Surat 01.pdf', size: 1024 }).ok, true);
  assert.equal(validateOutgoingAttachment({ originalname: 'bad.exe', size: 1024 }).ok, false);
  assert.equal(validateOutgoingAttachment({ originalname: 'script.js', size: 1024 }).ok, false);
  assert.equal(validateOutgoingAttachment({ originalname: 'empty.pdf', size: 0 }).ok, false);
  assert.equal(validateOutgoingAttachment({ originalname: 'huge.pdf', size: MAX_ATTACHMENT_BYTES + 1 }).ok, false);
  assert.equal(validateOutgoingAttachment(undefined).ok, false);
});
