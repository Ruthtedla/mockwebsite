import { Router } from "express";
import { z } from "zod";
import { query } from "../db/index.js";
import { authenticate, requireModule } from "../middleware/auth.js";
import { logAudit } from "../middleware/audit.js";
import { getCustomerBalance } from "../services/calculations.js";

const router = Router();
router.use(authenticate, requireModule("customers"));

router.get("/", async (req, res) => {
  const customers = await query(
    `SELECT * FROM customers WHERE branch_id=$1 AND is_active=true ORDER BY customer_name`,
    [req.user!.branchId]
  );
  const withBalances = await Promise.all(customers.rows.map(async (c) => ({ ...c, ...(await getCustomerBalance(c.id)) })));
  res.json(withBalances);
});

router.get("/:id/statement", async (req, res) => {
  const id = String(req.params.id);
  const customer = await query(`SELECT * FROM customers WHERE id=$1 AND branch_id=$2`, [id, req.user!.branchId]);
  if (!customer.rows[0]) return res.status(404).json({ error: "Not found" });

  const sales = await query(`SELECT * FROM sales WHERE customer_id=$1 ORDER BY sale_date`, [id]);
  const payments = await query(`SELECT * FROM customer_payments WHERE customer_id=$1 ORDER BY payment_date`, [id]);
  const balance = await getCustomerBalance(id);
  res.json({ customer: customer.rows[0], sales: sales.rows, payments: payments.rows, balance });
});

router.get("/:id", async (req, res) => {
  const customer = await query(`SELECT * FROM customers WHERE id=$1 AND branch_id=$2`, [req.params.id, req.user!.branchId]);
  if (!customer.rows[0]) return res.status(404).json({ error: "Not found" });

  const sales = await query(`SELECT * FROM sales WHERE customer_id=$1 ORDER BY sale_date DESC`, [req.params.id]);
  const payments = await query(`SELECT * FROM customer_payments WHERE customer_id=$1 ORDER BY payment_date DESC`, [req.params.id]);
  const balance = await getCustomerBalance(req.params.id);
  res.json({ customer: customer.rows[0], sales: sales.rows, payments: payments.rows, balance });
});

router.post("/", async (req, res) => {
  const schema = z.object({
    customerName: z.string().min(2),
    phone: z.string().optional(),
    address: z.string().optional(),
    customerType: z.enum(["distributor", "shop"]),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });

  const result = await query(
    `INSERT INTO customers (branch_id, customer_name, phone, address, customer_type, created_by)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [req.user!.branchId, parsed.data.customerName, parsed.data.phone ?? null, parsed.data.address ?? null, parsed.data.customerType, req.user!.id]
  );
  await logAudit(req, "customer_created", "customer", result.rows[0].id);
  res.status(201).json(result.rows[0]);
});

router.patch("/:id", async (req, res) => {
  const schema = z.object({
    customerName: z.string().min(2).optional(),
    phone: z.string().optional(),
    address: z.string().optional(),
    customerType: z.enum(["distributor", "shop"]).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });

  const id = String(req.params.id);
  const result = await query(
    `UPDATE customers SET customer_name=COALESCE($1,customer_name), phone=COALESCE($2,phone),
     address=COALESCE($3,address), customer_type=COALESCE($4,customer_type), updated_by=$5, updated_at=NOW()
     WHERE id=$6 AND branch_id=$7 AND is_active=true RETURNING *`,
    [parsed.data.customerName ?? null, parsed.data.phone ?? null, parsed.data.address ?? null, parsed.data.customerType ?? null, req.user!.id, id, req.user!.branchId]
  );
  if (!result.rows[0]) return res.status(404).json({ error: "Not found" });
  await logAudit(req, "customer_updated", "customer", id);
  res.json(result.rows[0]);
});

router.delete("/:id", async (req, res) => {
  const id = String(req.params.id);
  await query(`UPDATE customers SET is_active=false, updated_by=$1 WHERE id=$2 AND branch_id=$3`, [req.user!.id, id, req.user!.branchId]);
  await logAudit(req, "customer_deactivated", "customer", id);
  res.json({ success: true });
});

export default router;
