import { Request } from "express";
import { query } from "../db/index.js";

export async function logAudit(
  req: Request,
  action: string,
  entityType?: string,
  entityId?: string,
  details?: Record<string, unknown>
) {
  if (!req.user) return;
  await query(
    `INSERT INTO audit_logs (branch_id, user_id, action, entity_type, entity_id, details, ip_address)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      req.user.branchId,
      req.user.id,
      action,
      entityType ?? null,
      entityId ?? null,
      details ? JSON.stringify(details) : null,
      req.ip,
    ]
  );
}
