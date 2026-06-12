import { Router } from "express";
import { z } from "zod";
import { query, pool } from "../db/index.js";
import { authenticate, requireModule } from "../middleware/auth.js";
import { logAudit } from "../middleware/audit.js";
import { computePaymentStatus, roundMoney } from "../utils/payment.js";
import { checkLowStockNotifications } from "../services/notifications.js";

const router = Router();
router.use(authenticate, requireModule("sales"));

router.get("/", async (req, res) => {
  const result = await query(
    `SELECT s.*, c.customer_name FROM sales s
     JOIN customers c ON c.id = s.customer_id
     WHERE s.branch_id=$1 ORDER BY s.sale_date DESC LIMIT 100`,
    [req.user!.branchId]
  );
  res.json(result.rows);
});

router.get("/:id", async (req, res) => {
  const sale = await query(`SELECT s.*, c.customer_name FROM sales s JOIN customers c ON c.id=s.customer_id WHERE s.id=$1`, [req.params.id]);
  if (!sale.rows[0]) return res.status(404).json({ error: "Not found" });
  const items = await query(
    `SELECT si.*, p.product_name FROM sale_items si JOIN products p ON p.id=si.product_id WHERE si.sale_id=$1`,
    [req.params.id]
  );
  const payments = await query(`SELECT * FROM customer_payments WHERE sale_id=$1 OR customer_id=$2 ORDER BY payment_date DESC`, [req.params.id, sale.rows[0].customer_id]);
  res.json({ sale: sale.rows[0], items: items.rows, payments: payments.rows });
});

router.post("/", async (req, res) => {
  const schema = z.object({
    orderNumber: z.string().min(2),
    saleDate: z.string(),
    customerId: z.string().uuid(),
    items: z.array(z.object({
      productId: z.string().uuid(),
      quantity: z.number().positive(),
      sellingPrice: z.number().nonnegative(),
    })).min(1),
    amountPaid: z.number().nonnegative().default(0),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    let totalAmount = 0;
    for (const item of parsed.data.items) {
      totalAmount += roundMoney(item.quantity * item.sellingPrice);
    }
    totalAmount = roundMoney(totalAmount);
    const paymentStatus = computePaymentStatus(totalAmount, parsed.data.amountPaid);

    const sale = await client.query(
      `INSERT INTO sales (branch_id, order_number, sale_date, customer_id, total_amount, amount_paid, payment_status, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [req.user!.branchId, parsed.data.orderNumber, parsed.data.saleDate, parsed.data.customerId, totalAmount, parsed.data.amountPaid, paymentStatus, req.user!.id]
    );

    for (const item of parsed.data.items) {
      const lineTotal = roundMoney(item.quantity * item.sellingPrice);
      await client.query(
        `INSERT INTO sale_items (sale_id, product_id, quantity, selling_price, line_total) VALUES ($1,$2,$3,$4,$5)`,
        [sale.rows[0].id, item.productId, item.quantity, item.sellingPrice, lineTotal]
      );

      const inv = await client.query(`SELECT current_stock FROM inventory WHERE product_id=$1 AND branch_id=$2 FOR UPDATE`, [item.productId, req.user!.branchId]);
      if (!inv.rows[0]) throw new Error("Product not in inventory");
      const newStock = Number(inv.rows[0].current_stock) - item.quantity;
      if (newStock < 0) throw new Error(`Insufficient stock for product`);

      await client.query(`UPDATE inventory SET current_stock=$1, updated_by=$2, updated_at=NOW() WHERE product_id=$3`, [newStock, req.user!.id, item.productId]);
      await client.query(
        `INSERT INTO inventory_movements (branch_id, product_id, movement_type, quantity, reference_type, reference_id, created_by)
         VALUES ($1,$2,'sale',$3,'sale',$4,$5)`,
        [req.user!.branchId, item.productId, -item.quantity, sale.rows[0].id, req.user!.id]
      );
    }

    if (parsed.data.amountPaid > 0) {
      await client.query(
        `INSERT INTO customer_payments (branch_id, customer_id, sale_id, payment_date, amount, created_by)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [req.user!.branchId, parsed.data.customerId, sale.rows[0].id, parsed.data.saleDate, parsed.data.amountPaid, req.user!.id]
      );
    }

    await client.query("COMMIT");
    await logAudit(req, "sale_created", "sale", sale.rows[0].id);
    void checkLowStockNotifications(req.user!.branchId).catch(console.error);
    res.status(201).json(sale.rows[0]);
  } catch (err: unknown) {
    await client.query("ROLLBACK");
    const msg = err instanceof Error ? err.message : "Sale failed";
    res.status(400).json({ error: msg });
  } finally {
    client.release();
  }
});

router.post("/payments", async (req, res) => {
  const schema = z.object({
    customerId: z.string().uuid(),
    saleId: z.string().uuid().optional(),
    paymentDate: z.string(),
    amount: z.number().positive(),
    notes: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const payment = await client.query(
      `INSERT INTO customer_payments (branch_id, customer_id, sale_id, payment_date, amount, notes, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [req.user!.branchId, parsed.data.customerId, parsed.data.saleId ?? null, parsed.data.paymentDate, parsed.data.amount, parsed.data.notes ?? null, req.user!.id]
    );

    if (parsed.data.saleId) {
      const sale = await client.query(`SELECT total_amount, amount_paid FROM sales WHERE id=$1 FOR UPDATE`, [parsed.data.saleId]);
      const newPaid = Number(sale.rows[0].amount_paid) + parsed.data.amount;
      const status = computePaymentStatus(Number(sale.rows[0].total_amount), newPaid);
      await client.query(`UPDATE sales SET amount_paid=$1, payment_status=$2, updated_at=NOW() WHERE id=$3`, [newPaid, status, parsed.data.saleId]);
    }

    await client.query("COMMIT");
    await logAudit(req, "customer_payment_created", "customer_payment", payment.rows[0].id);
    res.status(201).json(payment.rows[0]);
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
});

export default router;
