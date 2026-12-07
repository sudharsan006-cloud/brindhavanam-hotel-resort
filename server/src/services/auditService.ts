import { pool } from '../db/pool.js';

export async function recordAudit(params: {
  userId?: number | null;
  action: string;
  entityType: string;
  entityId?: string | number | null;
  details?: Record<string, unknown>;
}): Promise<void> {
  try {
    await pool.query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details)
       VALUES ($1, $2, $3, $4, $5::jsonb)`,
      [
        params.userId ?? null,
        params.action,
        params.entityType,
        params.entityId !== undefined && params.entityId !== null
          ? String(params.entityId)
          : null,
        JSON.stringify(params.details ?? {}),
      ]
    );
  } catch (err) {
    console.error('Audit log error:', err);
  }
}
