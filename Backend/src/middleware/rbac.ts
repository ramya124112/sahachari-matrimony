import { AuthenticatedRequest } from '../types';
import prisma from '../prisma';
import { Request, Response, NextFunction } from 'express';

export const requirePermission = (permission: string) => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } });
    }

    const userRoles = await prisma.userRole.findMany({
      where: { userId: req.user.id },
      include: { role: { include: { rolePermissions: { include: { permission: true } } } } },
    });

    const hasPermission = userRoles.some((ur) =>
      ur.role.rolePermissions.some((rp) => rp.permission.name === permission)
    );

    if (!hasPermission) {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Insufficient permissions' } });
    }

    next();
  };
};
