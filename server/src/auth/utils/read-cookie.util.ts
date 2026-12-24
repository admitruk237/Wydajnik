import type { Request } from 'express';

export function readCookie(req: Request, name: string): string | null {
  const cookies = req.cookies as Record<string, string | undefined> | undefined;
  return cookies?.[name] ?? null;
}
