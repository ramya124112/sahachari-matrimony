import { Request, Response, NextFunction } from 'express';
import cookieParser from 'cookie-parser';
import csurf from 'csurf';

export const csrfProtection = csurf({ cookie: true });

export const csrfTokenRoute = (req: Request, res: Response) => {
  res.json({ csrfToken: (req as any).csrfToken() });
};
