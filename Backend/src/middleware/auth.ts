import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AuthenticatedRequest } from '../types';
import { config } from '../config';
import prisma from '../prisma';

function sendUnauthorized(res: Response, message: string) {
  return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message } });
}

export const verifyAccessToken = async (token: string): Promise<any> => {
  try {
    const decoded = jwt.verify(token, config.jwtSecret) as any;
    if (decoded.type !== 'access') {
      throw new Error('Invalid token type');
    }
    return decoded;
  } catch (err) {
    throw new Error('Invalid or expired token');
  }
};

export const verifyRefreshToken = async (token: string): Promise<any> => {
  try {
    const decoded = jwt.verify(token, config.jwtRefreshSecret) as any;
    if (decoded.type !== 'refresh') {
      throw new Error('Invalid token type');
    }
    return decoded;
  } catch (err) {
    throw new Error('Invalid or expired token');
  }
};

export const authenticate = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return sendUnauthorized(res, 'No token provided');
    }
    const token = authHeader.split(' ')[1];
    const payload = await verifyAccessToken(token);
    
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, isActive: true, roles: { include: { role: { select: { name: true } } } } }
    });
    
    if (!user || !user.isActive) {
      return sendUnauthorized(res, 'User not found or inactive');
    }
    
    req.user = {
      id: user.id,
      email: user.email,
      roles: user.roles.map((r: any) => r.role.name),
    };
    
    next();
  } catch (error) {
    return sendUnauthorized(res, 'Invalid token');
  }
};

export const authenticateOptional = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    try {
      const token = authHeader.split(' ')[1];
      const payload = await verifyAccessToken(token);
      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, email: true, isActive: true, roles: { include: { role: { select: { name: true } } } } }
      });
      if (user && user.isActive) {
        req.user = {
          id: user.id,
          email: user.email,
          roles: user.roles.map((r: any) => r.role.name),
        };
      }
    } catch (error) {
      // ignore invalid token for optional auth
    }
  }
  next();
};
