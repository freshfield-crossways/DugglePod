// Bound upload memory while consuming a request body, including chunked requests
// without Content-Length. No media is written before the full bounded read succeeds.
export class UploadTooLargeError extends Error {
  constructor() { super('Image too large'); this.name = 'UploadTooLargeError'; }
}
export async function readBoundedUpload(request, limitBytes) {
  if (!Number.isSafeInteger(limitBytes) || limitBytes < 1) throw new TypeError('Invalid upload limit');
  if (!request?.body || typeof request.body.getReader !== 'function') throw new TypeError('Missing request body');
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!(value instanceof Uint8Array)) throw new TypeError('Invalid body chunk');
      if (value.byteLength > limitBytes - total) {
        // Stop reading immediately; do not retain an oversized chunk.
        try { await reader.cancel('Upload limit exceeded'); } catch {}
        throw new UploadTooLargeError();
      }
      total += value.byteLength;
      chunks.push(value);
    }
  } finally {
    try { reader.releaseLock(); } catch {}
  }
  if (total === 0) throw new TypeError('Empty upload');
  const result = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return result;
}
