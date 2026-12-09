import { pool } from '../db/pool.js';
import { signToken, type AuthUser } from '../middleware/auth.js';

export async function buildAuthPayloadByUserId(userId: number): Promise<{ token: string; user: AuthUser }> {
  const userRes = await pool.query(
    `SELECT u.id, u.email, u.full_name, r.code AS role_code, r.name AS role_name,
            r.stakeholder_group, r.permissions
     FROM users u
     JOIN roles r ON r.id = u.role_id
     WHERE u.id = $1`,
    [userId]
  );

  if (userRes.rowCount === 0) {
    throw Object.assign(new Error('User not found'), { statusCode: 404 });
  }

  const userRow = userRes.rows[0];
  const [guestRes, rolesRes] = await Promise.all([
    pool.query('SELECT id FROM guests WHERE user_id = $1 OR email = $2 LIMIT 1', [userRow.id, userRow.email]),
    pool.query(
      `SELECT r.code, r.permissions
       FROM user_roles ur
       JOIN roles r ON r.id = ur.role_id
       WHERE ur.user_id = $1`,
      [userRow.id]
    ),
  ]);

  const roleCodes = new Set<string>([userRow.role_code]);
  const permSet = new Set<string>(Array.isArray(userRow.permissions) ? userRow.permissions : []);
  for (const row of rolesRes.rows) {
    roleCodes.add(row.code);
    if (Array.isArray(row.permissions)) {
      for (const p of row.permissions) permSet.add(p);
    }
  }

  const authUser: AuthUser = {
    id: userRow.id,
    email: userRow.email,
    fullName: userRow.full_name,
    roleCode: userRow.role_code,
    roleName: userRow.role_name,
    stakeholderGroup: userRow.stakeholder_group,
    permissions: Array.from(permSet),
    roles: Array.from(roleCodes),
    guestId: guestRes.rows[0]?.id ?? null,
  };

  return { token: signToken(authUser), user: authUser };
}
