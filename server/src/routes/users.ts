import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { query } from "../db/index.js";
import { authenticate, requireOwner } from "../middleware/auth.js";
import { logAudit } from "../middleware/audit.js";

const router = Router();
router.use(authenticate, requireOwner);

const userSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  role: z.enum(["owner", "employee"]),
  password: z.string().min(6).optional(),
  allowedModules: z.array(z.string()).optional(),
});

router.get("/", async (req, res) => {
  const result = await query(
    `SELECT id, full_name, email, phone, role, status, allowed_modules, created_at, updated_at
     FROM users WHERE branch_id = $1 ORDER BY full_name`,
    [req.user!.branchId]
  );
  res.json(result.rows);
});

router.post("/", async (req, res) => {
  const parsed = userSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });
  if (!parsed.data.password) return res.status(400).json({ error: "Password required" });

  const hash = await bcrypt.hash(parsed.data.password, 12);
  const result = await query(
    `INSERT INTO users (branch_id, full_name, email, phone, password_hash, role, allowed_modules, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id, full_name, email, role, status`,
    [
      req.user!.branchId,
      parsed.data.fullName,
      parsed.data.email.toLowerCase(),
      parsed.data.phone ?? null,
      hash,
      parsed.data.role,
      parsed.data.allowedModules ?? [],
      req.user!.id,
    ]
  );
  await logAudit(req, "user_created", "user", result.rows[0].id);
  res.status(201).json(result.rows[0]);
});

router.patch("/:id/status", async (req, res) => {
  const { status } = req.body;
  if (!["active", "inactive"].includes(status)) return res.status(400).json({ error: "Invalid status" });
  if (req.params.id === req.user!.id) return res.status(400).json({ error: "Cannot deactivate yourself" });

  await query(`UPDATE users SET status=$1, updated_by=$2, updated_at=NOW() WHERE id=$3 AND branch_id=$4`, [
    status, req.user!.id, req.params.id, req.user!.branchId,
  ]);
  await logAudit(req, "user_status_changed", "user", req.params.id, { status });
  res.json({ success: true });
});

router.patch("/:id/modules", async (req, res) => {
  const { allowedModules } = req.body;
  if (!Array.isArray(allowedModules)) return res.status(400).json({ error: "allowedModules must be an array" });
  if (req.params.id === req.user!.id && req.user!.role !== "owner") {
    return res.status(400).json({ error: "Cannot change your own modules" });
  }
  await query(`UPDATE users SET allowed_modules=$1, updated_by=$2, updated_at=NOW() WHERE id=$3 AND branch_id=$4`, [
    allowedModules, req.user!.id, req.params.id, req.user!.branchId,
  ]);
  await logAudit(req, "user_modules_updated", "user", req.params.id, { allowedModules });
  res.json({ success: true });
});

router.post("/:id/reset-password", async (req, res) => {
  const { password } = req.body;
  if (!password || password.length < 6) return res.status(400).json({ error: "Password min 6 chars" });
  const hash = await bcrypt.hash(password, 12);
  await query(`UPDATE users SET password_hash=$1, updated_by=$2, updated_at=NOW() WHERE id=$3 AND branch_id=$4`, [
    hash, req.user!.id, req.params.id, req.user!.branchId,
  ]);
  await logAudit(req, "password_reset", "user", req.params.id);
  res.json({ success: true });
});

router.delete("/:id", async (req, res) => {
  if (req.params.id === req.user!.id) return res.status(400).json({ error: "Cannot delete yourself" });
  await query(`UPDATE users SET status='inactive', updated_by=$1, updated_at=NOW() WHERE id=$2 AND branch_id=$3`, [
    req.user!.id, req.params.id, req.user!.branchId,
  ]);
  await logAudit(req, "user_deactivated", "user", req.params.id);
  res.json({ success: true });
});

export default router;
