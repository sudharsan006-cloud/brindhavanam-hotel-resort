import type { Request, Response, NextFunction } from 'express';

export const STAFF_ROLES = [
  'admin',
  'front_office',
  'housekeeping',
  'fb_staff',
  'concierge',
  'finance',
  'marketing',
  'operator',
] as const;

export const MANAGEMENT_ROLES = [
  'admin',
  'front_office',
  'housekeeping',
  'fb_staff',
  'concierge',
  'finance',
  'marketing',
  'operator',
  'investor',
] as const;

export function getUserRoles(user: { roleCode: string; roles?: string[] }): string[] {
  return Array.from(new Set([user.roleCode, ...(user.roles ?? [])].filter(Boolean)));
}

export function userHasAnyRole(
  user: { roleCode: string; roles?: string[] } | undefined,
  allowedRoles: string[]
): boolean {
  if (!user) return false;
  const held = getUserRoles(user);
  if (held.includes('admin')) return true;
  return allowedRoles.some((r) => held.includes(r));
}

export function requireRole(...allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }
    if (userHasAnyRole(req.user, allowedRoles)) {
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
