import type { NextFunction, Request, Response } from 'express';

export function disableResponseCache(_req: Request, res: Response, next: NextFunction): void {
  res.set('Cache-Control', 'no-store');
  next();
}
