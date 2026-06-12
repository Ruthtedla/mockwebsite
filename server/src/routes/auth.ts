import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { query } from "../db/index.js";
import { authenticate, signToken } from "../middleware/auth.js";
import { logAudit } from "../middleware/audit.js";

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

router.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });

  const result = await query(
    `SELECT id, branch_id, full_name, email, password_hash, role, status, allowed_modules
     FROM users WHERE email = $1`,
    [parsed.data.email.toLowerCase()]
  );
  const user = result.rows[0];
  if (!user) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  const valid = await bcrypt.compare(parsed.data.password, user.password_hash);
  await query(
    `INSERT INTO login_history (user_id, ip_address, user_agent, success) VALUES ($1, $2, $3, $4)`,
    [user.id, req.ip, req.headers["user-agent"], valid]
  );

  if (!valid || user.status !== "active") {
    return res.status(401).json({ error: user.status !== "active" ? "Account deactivated" : "Invalid email or password" });
  }

  const authUser = {
    id: user.id,
    branchId: user.branch_id,
    fullName: user.full_name,
    email: user.email,
    role: user.role,
    status: user.status,
    allowedModules: user.allowed_modules || [],
  };

  const token = signToken(authUser);
  res.json({ token, user: authUser });
});

router.get("/me", authenticate, async (req, res) => {
  res.json({ user: req.user });
});

router.post("/change-password", authenticate, async (req, res) => {
  const schema = z.object({ currentPassword: z.string(), newPassword: z.string().min(6) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input" });

  const result = await query(`SELECT password_hash FROM users WHERE id=$1`, [req.user!.id]);
  const valid = await bcrypt.compare(parsed.data.currentPassword, result.rows[0].password_hash);
  if (!valid) return res.status(400).json({ error: "Current password incorrect" });

  const hash = await bcrypt.hash(parsed.data.newPassword, 12);
  await query(`UPDATE users SET password_hash=$1, updated_by=$2, updated_at=NOW() WHERE id=$3`, [hash, req.user!.id, req.user!.id]);
  await logAudit(req, "password_changed", "user", req.user!.id);
  res.json({ success: true });
});

export default router;
