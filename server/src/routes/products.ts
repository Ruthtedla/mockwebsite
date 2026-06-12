import { Router } from "express";
import { z } from "zod";
import { query } from "../db/index.js";
import { authenticate, requireModule, requireOwner } from "../middleware/auth.js";
import { logAudit } from "../middleware/audit.js";

const router = Router();
router.use(authenticate, requireModule("products"));

router.get("/", async (req, res) => {
  const result = await query(
    `SELECT p.*, i.current_stock, i.low_stock_threshold
     FROM products p LEFT JOIN inventory i ON i.product_id = p.id
     WHERE p.branch_id=$1 AND p.is_active=true ORDER BY p.product_name`,
    [req.user!.branchId]
  );
  res.json(result.rows);
});

router.post("/", requireOwner, async (req, res) => {
  const schema = z.object({
    productName: z.string().min(2),
    sellingPrice: z.number().nonnegative(),
    unit: z.string().default("unit"),
    isMilk: z.boolean().default(false),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });

  const client = await (await import("../db/index.js")).pool.connect();
  try {
    await client.query("BEGIN");
    const prod = await client.query(
      `INSERT INTO products (branch_id, product_name, selling_price, unit, is_milk, created_by)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [req.user!.branchId, parsed.data.productName, parsed.data.sellingPrice, parsed.data.unit, parsed.data.isMilk, req.user!.id]
    );
    await client.query(
      `INSERT INTO inventory (branch_id, product_id, current_stock) VALUES ($1,$2,0)`,
      [req.user!.branchId, prod.rows[0].id]
    );
    await client.query("COMMIT");
    await logAudit(req, "product_created", "product", prod.rows[0].id);
    res.status(201).json(prod.rows[0]);
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
});

router.patch("/:id", requireOwner, async (req, res) => {
  const { productName, sellingPrice, unit } = req.body;
  const result = await query(
    `UPDATE products SET product_name=COALESCE($1,product_name), selling_price=COALESCE($2,selling_price),
     unit=COALESCE($3,unit), updated_by=$4, updated_at=NOW()
     WHERE id=$5 AND branch_id=$6 RETURNING *`,
    [productName ?? null, sellingPrice ?? null, unit ?? null, req.user!.id, String(req.params.id), req.user!.branchId]
  );
  if (!result.rows[0]) return res.status(404).json({ error: "Not found" });
  await logAudit(req, "product_updated", "product", String(req.params.id));
  res.json(result.rows[0]);
});

router.delete("/:id", requireOwner, async (req, res) => {
  const id = String(req.params.id);
  await query(`UPDATE products SET is_active=false, updated_by=$1 WHERE id=$2 AND branch_id=$3`, [req.user!.id, id, req.user!.branchId]);
  await logAudit(req, "product_deleted", "product", id);
  res.json({ success: true });
});

export default router;
