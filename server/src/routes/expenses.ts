import { Router } from "express";
import { z } from "zod";
import { query } from "../db/index.js";
import { authenticate, requireModule, requireOwner } from "../middleware/auth.js";
import { logAudit } from "../middleware/audit.js";

const router = Router();
router.use(authenticate, requireModule("expenses"));

router.get("/categories", async (req, res) => {
  const result = await query(`SELECT * FROM expense_categories WHERE branch_id=$1 AND is_active=true ORDER BY name`, [req.user!.branchId]);
  res.json(result.rows);
});

router.post("/categories", requireOwner, async (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: "Name required" });
  const result = await query(
    `INSERT INTO expense_categories (branch_id, name, created_by) VALUES ($1,$2,$3) RETURNING *`,
    [req.user!.branchId, name, req.user!.id]
  );
  res.status(201).json(result.rows[0]);
});

router.delete("/categories/:id", requireOwner, async (req, res) => {
  await query(`UPDATE expense_categories SET is_active=false WHERE id=$1 AND branch_id=$2`, [req.params.id, req.user!.branchId]);
  res.json({ success: true });
});

router.get("/", async (req, res) => {
  const result = await query(
    `SELECT e.*, c.name as category_name FROM expenses e
     JOIN expense_categories c ON c.id = e.category_id
     WHERE e.branch_id=$1 ORDER BY e.expense_date DESC LIMIT 100`,
    [req.user!.branchId]
  );
  res.json(result.rows);
});

router.post("/", async (req, res) => {
  const schema = z.object({
    expenseDate: z.string(),
    categoryId: z.string().uuid(),
    description: z.string().optional(),
    amount: z.number().positive(),
    employeeId: z.string().uuid().optional(),
    receiptUrl: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });

  const result = await query(
    `INSERT INTO expenses (branch_id, expense_date, category_id, description, amount, employee_id, receipt_url, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [req.user!.branchId, parsed.data.expenseDate, parsed.data.categoryId, parsed.data.description ?? null, parsed.data.amount, parsed.data.employeeId ?? null, parsed.data.receiptUrl ?? null, req.user!.id]
  );
  await logAudit(req, "expense_created", "expense", result.rows[0].id);
  res.status(201).json(result.rows[0]);
});

router.patch("/:id", async (req, res) => {
  const schema = z.object({
    expenseDate: z.string().optional(),
    categoryId: z.string().uuid().optional(),
    description: z.string().optional(),
    amount: z.number().positive().optional(),
    receiptUrl: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });

  const id = String(req.params.id);
  const result = await query(
    `UPDATE expenses SET expense_date=COALESCE($1,expense_date), category_id=COALESCE($2,category_id),
     description=COALESCE($3,description), amount=COALESCE($4,amount), receipt_url=COALESCE($5,receipt_url)
     WHERE id=$6 AND branch_id=$7 RETURNING *`,
    [parsed.data.expenseDate ?? null, parsed.data.categoryId ?? null, parsed.data.description ?? null, parsed.data.amount ?? null, parsed.data.receiptUrl ?? null, id, req.user!.branchId]
  );
  if (!result.rows[0]) return res.status(404).json({ error: "Not found" });
  await logAudit(req, "expense_updated", "expense", id);
  res.json(result.rows[0]);
});

router.delete("/:id", async (req, res) => {
  const id = String(req.params.id);
  await query(`DELETE FROM expenses WHERE id=$1 AND branch_id=$2`, [id, req.user!.branchId]);
  await logAudit(req, "expense_deleted", "expense", id);
  res.json({ success: true });
});

export default router;
