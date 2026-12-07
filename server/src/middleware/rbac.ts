import type { Request, Response, NextFunction } from 'express';

export const STAFF_ROLES = [
  'admin',
  'front_office',
  'housekeeping',
  'fb_staff',
  'concierge',
  'finance',
  'marketing',
] as const;

export const MANAGEMENT_ROLES = [
  'admin',
  'front_office',
  'housekeeping',
  'fb_staff',
  'concierge',
  'finance',
  'marketing',
  'investor',
] as const;

export function requireRole(...allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (
      req.user.roleCode === 'admin' ||
      allowedRoles.includes(req.user.roleCode)
    ) {
      next();
      return;
    }
    res.status(403).json({
      error: `Access restricted. Required role: ${allowedRoles.join(', ')}`,
    });
  };
}

export function requirePermission(permission: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (
      req.user.roleCode === 'admin' ||
      req.user.permissions.includes('*') ||
      req.user.permissions.includes(permission)
    ) {
      next();
      return;
    }
    res.status(403).json({
      error: `Permission '${permission}' is required for this resource`,
    });
  };
}
