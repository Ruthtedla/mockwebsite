import { Router } from "express";
import { z } from "zod";
import { query } from "../db/index.js";
import { authenticate, requireOwner } from "../middleware/auth.js";
import { logAudit } from "../middleware/audit.js";
import { checkSalaryReminderNotifications } from "../services/salary.js";

const router = Router();
router.use(authenticate, requireOwner);

router.get("/", async (req, res) => {
  const result = await query(
    `SELECT e.*, u.email as user_email, u.role FROM employees e
     LEFT JOIN users u ON u.id = e.user_id WHERE e.branch_id=$1 ORDER BY e.full_name`,
    [req.user!.branchId]
  );
  res.json(result.rows);
});

router.post("/", async (req, res) => {
  const schema = z.object({
    fullName: z.string().min(2),
    phone: z.string().optional(),
    email: z.string().email().optional().or(z.literal("")),
    position: z.string().optional(),
    hireDate: z.string().optional(),
    salary: z.number().nonnegative().optional(),
    userId: z.string().uuid().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });

  const result = await query(
    `INSERT INTO employees (branch_id, user_id, full_name, phone, email, position, hire_date, salary, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [
      req.user!.branchId,
      parsed.data.userId ?? null,
      parsed.data.fullName,
      parsed.data.phone ?? null,
      parsed.data.email || null,
      parsed.data.position ?? null,
      parsed.data.hireDate ?? null,
      parsed.data.salary ?? null,
      req.user!.id,
    ]
  );
  await logAudit(req, "employee_created", "employee", result.rows[0].id);
  res.status(201).json(result.rows[0]);
});

router.patch("/:id", async (req, res) => {
  const schema = z.object({
    fullName: z.string().min(2).optional(),
    phone: z.string().optional(),
    email: z.string().email().optional().or(z.literal("")),
    position: z.string().optional(),
    hireDate: z.string().optional(),
    salary: z.number().nonnegative().optional(),
    salaryPaymentStatus: z.enum(["paid", "unpaid"]).optional(),
    salaryPaidDate: z.string().nullable().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });

  const id = String(req.params.id);
  const existing = await query(`SELECT * FROM employees WHERE id=$1 AND branch_id=$2`, [id, req.user!.branchId]);
  if (!existing.rows[0]) return res.status(404).json({ error: "Employee not found" });

  let status = parsed.data.salaryPaymentStatus ?? existing.rows[0].salary_payment_status;
  let paidDate = parsed.data.salaryPaidDate !== undefined ? parsed.data.salaryPaidDate : existing.rows[0].salary_paid_date;
  if (parsed.data.salaryPaymentStatus === "paid" && paidDate === null && parsed.data.salaryPaidDate === undefined) {
    paidDate = new Date().toISOString().slice(0, 10);
  }
  if (status === "unpaid" && parsed.data.salaryPaymentStatus === "unpaid") paidDate = null;

  const result = await query(
    `UPDATE employees SET
       full_name=COALESCE($1,full_name), phone=COALESCE($2,phone), email=COALESCE($3,email),
       position=COALESCE($4,position), hire_date=COALESCE($5,hire_date), salary=COALESCE($6,salary),
       salary_payment_status=$7, salary_paid_date=$8, updated_by=$9, updated_at=NOW()
     WHERE id=$10 AND branch_id=$11 RETURNING *`,
    [
      parsed.data.fullName ?? null,
      parsed.data.phone ?? null,
      parsed.data.email || null,
      parsed.data.position ?? null,
      parsed.data.hireDate ?? null,
      parsed.data.salary ?? null,
      status,
      paidDate,
      req.user!.id,
      id,
      req.user!.branchId,
    ]
  );
  await logAudit(req, "employee_updated", "employee", id);
  void checkSalaryReminderNotifications(req.user!.branchId).catch(console.error);
  res.json(result.rows[0]);
});

router.delete("/:id", async (req, res) => {
  const id = String(req.params.id);
  await query(`UPDATE employees SET status='inactive', updated_by=$1, updated_at=NOW() WHERE id=$2 AND branch_id=$3`, [req.user!.id, id, req.user!.branchId]);
  await logAudit(req, "employee_deactivated", "employee", id);
  res.json({ success: true });
});

router.get("/:id/activity", async (req, res) => {
  const userId = await query(`SELECT user_id FROM employees WHERE id=$1`, [req.params.id]);
  if (!userId.rows[0]?.user_id) return res.json({ auditLogs: [], loginHistory: [] });

  const [audit, login] = await Promise.all([
    query(`SELECT * FROM audit_logs WHERE user_id=$1 ORDER BY created_at DESC LIMIT 50`, [userId.rows[0].user_id]),
    query(`SELECT * FROM login_history WHERE user_id=$1 ORDER BY created_at DESC LIMIT 20`, [userId.rows[0].user_id]),
  ]);
  res.json({ auditLogs: audit.rows, loginHistory: login.rows });
});

export default router;
