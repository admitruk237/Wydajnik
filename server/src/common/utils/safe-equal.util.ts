import { timingSafeEqual } from 'crypto';

export function isSameSecret(expected: string, provided: string, encoding: BufferEncoding = 'utf8'): boolean {
  const expectedBuffer = Buffer.from(expected, encoding);
  const providedBuffer = Buffer.from(provided, encoding);
  return expectedBuffer.length === providedBuffer.length && timingSafeEqual(expectedBuffer, providedBuffer);
}
