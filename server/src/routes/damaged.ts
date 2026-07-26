import { Router } from "express";
import { z } from "zod";
import { query, pool } from "../db/index.js";
import { authenticate, requireModule } from "../middleware/auth.js";
import { logAudit } from "../middleware/audit.js";
import { roundMoney } from "../utils/payment.js";

const router = Router();
router.use(authenticate, requireModule("damaged"));

router.get("/", async (req, res) => {
  const result = await query(
    `SELECT d.*, p.product_name, p.selling_price FROM damaged_products d
     JOIN products p ON p.id = d.product_id WHERE d.branch_id=$1 ORDER BY d.damage_date DESC`,
    [req.user!.branchId]
  );
  res.json(result.rows);
});

router.post("/", async (req, res) => {
  const schema = z.object({
    productId: z.string().uuid(),
    quantity: z.number().positive(),
    damageDate: z.string(),
    reason: z.string().optional(),
    photoUrl: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const product = await client.query(`SELECT selling_price FROM products WHERE id=$1`, [parsed.data.productId]);
    const lossValue = roundMoney(parsed.data.quantity * Number(product.rows[0]?.selling_price ?? 0));

    const inv = await client.query(`SELECT current_stock FROM inventory WHERE product_id=$1 AND branch_id=$2 FOR UPDATE`, [parsed.data.productId, req.user!.branchId]);
    const newStock = Number(inv.rows[0]?.current_stock ?? 0) - parsed.data.quantity;
    if (newStock < 0) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "Insufficient stock" });
    }

    const result = await client.query(
      `INSERT INTO damaged_products (branch_id, product_id, quantity, damage_date, reason, photo_url, loss_value, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [req.user!.branchId, parsed.data.productId, parsed.data.quantity, parsed.data.damageDate, parsed.data.reason ?? null, parsed.data.photoUrl ?? null, lossValue, req.user!.id]
    );

    await client.query(`UPDATE inventory SET current_stock=$1, updated_by=$2, updated_at=NOW() WHERE product_id=$3`, [newStock, req.user!.id, parsed.data.productId]);
    await client.query(
      `INSERT INTO inventory_movements (branch_id, product_id, movement_type, quantity, reference_type, reference_id, created_by)
       VALUES ($1,$2,'damage',$3,'damaged_product',$4,$5)`,
      [req.user!.branchId, parsed.data.productId, -parsed.data.quantity, result.rows[0].id, req.user!.id]
    );

    await client.query("COMMIT");
    await logAudit(req, "damaged_product_created", "damaged_product", result.rows[0].id);
    res.status(201).json(result.rows[0]);
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
});

router.patch("/:id", async (req, res) => {
  const existing = await query(`SELECT * FROM damaged_products WHERE id=$1`, [req.params.id]);
  if (!existing.rows[0]) return res.status(404).json({ error: "Not found" });

  const { quantity, reason } = req.body;
  const fields: string[] = [];
  const values: unknown[] = [];
  let i = 1;

  if (quantity !== undefined) { fields.push(`quantity=$${i++}`); values.push(quantity); }
  if (reason !== undefined) { fields.push(`reason=$${i++}`); values.push(reason); }
  fields.push(`updated_by=$${i++}`); values.push(req.user!.id);
  values.push(req.params.id);

  const result = await query(`UPDATE damaged_products SET ${fields.join(", ")}, updated_at=NOW() WHERE id=$${i} RETURNING *`, values);

  await query(
    `INSERT INTO damaged_product_history (damaged_product_id, field_changed, old_value, new_value, edited_by)
     VALUES ($1,'update', $2, $3, $4)`,
    [req.params.id, JSON.stringify(existing.rows[0]), JSON.stringify(result.rows[0]), req.user!.id]
  );
  await logAudit(req, "damaged_product_updated", "damaged_product", req.params.id);
  res.json(result.rows[0]);
});

router.delete("/:id", async (req, res) => {
  const id = String(req.params.id);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const existing = await client.query(`SELECT * FROM damaged_products WHERE id=$1 AND branch_id=$2`, [id, req.user!.branchId]);
    if (!existing.rows[0]) return res.status(404).json({ error: "Not found" });

    await client.query(
      `UPDATE inventory SET current_stock = current_stock + $1, updated_by=$2, updated_at=NOW() WHERE product_id=$3`,
      [existing.rows[0].quantity, req.user!.id, existing.rows[0].product_id]
    );
    await client.query(`DELETE FROM damaged_products WHERE id=$1`, [id]);
    await client.query("COMMIT");
    await logAudit(req, "damaged_product_deleted", "damaged_product", id);
    res.json({ success: true });
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
});

export default router;
