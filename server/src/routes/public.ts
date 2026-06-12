import { Router } from "express";
import { z } from "zod";
import { query, pool } from "../db/index.js";
import { computePaymentStatus, roundMoney } from "../utils/payment.js";
import { checkLowStockNotifications, createNotification } from "../services/notifications.js";

const router = Router();

const COMPANY = {
  name: "Maleda Dairy",
  tagline: "Enjoy Every Last Drop",
  taglineAm: "እስከ መጨረሻው ጠብታ ይለድዱ",
  email: "maledamilk@gmail.com",
  phones: ["+251941973738", "+251911529767", "+251911251601"],
  address: "Addis Ababa, Ethiopia",
  motto: "Natural & Farm Fresh Milk",
};

async function getMainBranch() {
  const result = await query<{ id: string }>(
    `SELECT id FROM branches WHERE code = 'MAIN' AND is_active = true LIMIT 1`
  );
  if (!result.rows[0]) throw new Error("Branch not configured");
  return result.rows[0].id;
}

async function getOwnerId(branchId: string) {
  const result = await query<{ id: string }>(
    `SELECT id FROM users WHERE branch_id = $1 AND role = 'owner' AND status = 'active' LIMIT 1`,
    [branchId]
  );
  return result.rows[0]?.id ?? null;
}

router.get("/info", (_req, res) => {
  res.json(COMPANY);
});

router.get("/products", async (_req, res) => {
  const branchId = await getMainBranch();
  const result = await query(
    `SELECT p.id, p.product_name, p.selling_price, p.unit, p.is_milk, i.current_stock
     FROM products p
     JOIN inventory i ON i.product_id = p.id
     WHERE p.branch_id = $1 AND p.is_active = true AND i.current_stock > 0
     ORDER BY p.is_milk DESC, p.product_name`,
    [branchId]
  );
  res.json(result.rows);
});

router.post("/orders", async (req, res) => {
  const schema = z.object({
    customerName: z.string().min(2),
    phone: z.string().min(9),
    address: z.string().optional(),
    notes: z.string().optional(),
    items: z.array(z.object({
      productId: z.string().uuid(),
      quantity: z.number().positive(),
    })).min(1),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });

  const branchId = await getMainBranch();
  const ownerId = await getOwnerId(branchId);
  const saleDate = new Date().toISOString().slice(0, 10);
  const orderNumber = `WEB-${Date.now().toString(36).toUpperCase()}`;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    let customer = await client.query(
      `SELECT id FROM customers WHERE branch_id=$1 AND phone=$2 AND is_active=true LIMIT 1`,
      [branchId, parsed.data.phone]
    );
    if (!customer.rows[0]) {
      customer = await client.query(
        `INSERT INTO customers (branch_id, customer_name, phone, address, customer_type, created_by)
         VALUES ($1,$2,$3,$4,'shop',$5) RETURNING id`,
        [branchId, parsed.data.customerName, parsed.data.phone, parsed.data.address ?? null, ownerId]
      );
    } else {
      await client.query(
        `UPDATE customers SET customer_name=$1, address=COALESCE($2, address) WHERE id=$3`,
        [parsed.data.customerName, parsed.data.address ?? null, customer.rows[0].id]
      );
    }
    const customerId = customer.rows[0].id;

    const saleItems: { productId: string; quantity: number; sellingPrice: number }[] = [];
    let totalAmount = 0;

    for (const item of parsed.data.items) {
      const prod = await client.query(
        `SELECT p.selling_price, i.current_stock FROM products p
         JOIN inventory i ON i.product_id = p.id
         WHERE p.id=$1 AND p.branch_id=$2 AND p.is_active=true FOR UPDATE`,
        [item.productId, branchId]
      );
      if (!prod.rows[0]) throw new Error("Product unavailable");
      const stock = Number(prod.rows[0].current_stock);
      if (stock < item.quantity) throw new Error("Insufficient stock for one or more products");

      const sellingPrice = Number(prod.rows[0].selling_price);
      saleItems.push({ productId: item.productId, quantity: item.quantity, sellingPrice });
      totalAmount += roundMoney(item.quantity * sellingPrice);
    }
    totalAmount = roundMoney(totalAmount);
    const paymentStatus = computePaymentStatus(totalAmount, 0);

    const sale = await client.query(
      `INSERT INTO sales (branch_id, order_number, sale_date, customer_id, total_amount, amount_paid, payment_status, created_by)
       VALUES ($1,$2,$3,$4,$5,0,$6,$7) RETURNING *`,
      [branchId, orderNumber, saleDate, customerId, totalAmount, paymentStatus, ownerId]
    );

    for (const item of saleItems) {
      const lineTotal = roundMoney(item.quantity * item.sellingPrice);
      await client.query(
        `INSERT INTO sale_items (sale_id, product_id, quantity, selling_price, line_total) VALUES ($1,$2,$3,$4,$5)`,
        [sale.rows[0].id, item.productId, item.quantity, item.sellingPrice, lineTotal]
      );
      const inv = await client.query(`SELECT current_stock FROM inventory WHERE product_id=$1 AND branch_id=$2 FOR UPDATE`, [item.productId, branchId]);
      const newStock = Number(inv.rows[0].current_stock) - item.quantity;
      await client.query(`UPDATE inventory SET current_stock=$1, updated_by=$2, updated_at=NOW() WHERE product_id=$3`, [newStock, ownerId, item.productId]);
      await client.query(
        `INSERT INTO inventory_movements (branch_id, product_id, movement_type, quantity, reference_type, reference_id, created_by)
         VALUES ($1,$2,'sale',$3,'sale',$4,$5)`,
        [branchId, item.productId, -item.quantity, sale.rows[0].id, ownerId]
      );
    }

    await client.query("COMMIT");

    void checkLowStockNotifications(branchId).catch(console.error);
    void createNotification(
      branchId,
      "web_order",
      `New online order ${orderNumber}`,
      `${parsed.data.customerName} ordered for ${totalAmount} ETB${parsed.data.notes ? ` — ${parsed.data.notes}` : ""}`
    ).catch(console.error);

    res.status(201).json({
      orderNumber,
      totalAmount,
      message: "Order placed successfully! We will contact you to confirm delivery.",
    });
  } catch (err: unknown) {
    await client.query("ROLLBACK");
    const msg = err instanceof Error ? err.message : "Order failed";
    res.status(400).json({ error: msg });
  } finally {
    client.release();
  }
});

export default router;
