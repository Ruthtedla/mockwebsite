import { Router } from "express";
import { z } from "zod";
import { query, pool } from "../db/index.js";
import { authenticate, requireModule } from "../middleware/auth.js";
import { logAudit } from "../middleware/audit.js";
import { roundMoney } from "../utils/payment.js";

const router = Router();
router.use(authenticate, requireModule("milk-collection"));

async function adjustMilkStock(client: { query: typeof pool.query }, branchId: string, userId: string, litersDelta: number, referenceId: string, movementType: string) {
  if (litersDelta === 0) return;
  const milkUnits = roundMoney(Math.abs(litersDelta) / 0.5);
  const milkProduct = await client.query(
    `SELECT p.id FROM products p JOIN inventory i ON i.product_id = p.id
     WHERE p.branch_id=$1 AND p.is_milk=true AND p.is_active=true LIMIT 1`,
    [branchId]
  );
  if (!milkProduct.rows[0]) return;

  const sign = litersDelta > 0 ? 1 : -1;
  const inv = await client.query(`SELECT current_stock FROM inventory WHERE product_id=$1 AND branch_id=$2 FOR UPDATE`, [milkProduct.rows[0].id, branchId]);
  const newStock = Number(inv.rows[0].current_stock) + sign * milkUnits;
  if (newStock < 0) throw new Error("Insufficient milk stock to reverse collection");

  await client.query(`UPDATE inventory SET current_stock=$1, updated_by=$2, updated_at=NOW() WHERE product_id=$3`, [newStock, userId, milkProduct.rows[0].id]);
  await client.query(
    `INSERT INTO inventory_movements (branch_id, product_id, movement_type, quantity, reference_type, reference_id, created_by)
     VALUES ($1,$2,$3,$4,'milk_collection',$5,$6)`,
    [branchId, milkProduct.rows[0].id, movementType, sign * milkUnits, referenceId, userId]
  );
}

router.get("/", async (req, res) => {
  const result = await query(
    `SELECT mc.*, f.farmer_name FROM milk_collections mc
     JOIN farmers f ON f.id = mc.farmer_id
     WHERE mc.branch_id=$1 ORDER BY mc.collection_date DESC LIMIT 100`,
    [req.user!.branchId]
  );
  res.json(result.rows);
});

router.patch("/:id", async (req, res) => {
  const schema = z.object({
    collectionDate: z.string().optional(),
    liters: z.number().positive().optional(),
    pricePerLiter: z.number().nonnegative().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });

  const id = String(req.params.id);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const existing = await client.query(`SELECT * FROM milk_collections WHERE id=$1 AND branch_id=$2 FOR UPDATE`, [id, req.user!.branchId]);
    if (!existing.rows[0]) return res.status(404).json({ error: "Not found" });

    const oldLiters = Number(existing.rows[0].liters);
    const newLiters = parsed.data.liters ?? oldLiters;
    const newPrice = parsed.data.pricePerLiter ?? Number(existing.rows[0].price_per_liter);
    const newDate = parsed.data.collectionDate ?? existing.rows[0].collection_date;
    const totalAmount = roundMoney(newLiters * newPrice);

    await adjustMilkStock(client, req.user!.branchId, req.user!.id, newLiters - oldLiters, id, "adjustment");

    const result = await client.query(
      `UPDATE milk_collections SET collection_date=$1, liters=$2, price_per_liter=$3, total_amount=$4
       WHERE id=$5 RETURNING *`,
      [newDate, newLiters, newPrice, totalAmount, id]
    );

    await client.query("COMMIT");
    await logAudit(req, "milk_collection_updated", "milk_collection", id);
    res.json(result.rows[0]);
  } catch (err: unknown) {
    await client.query("ROLLBACK");
    res.status(400).json({ error: err instanceof Error ? err.message : "Update failed" });
  } finally {
    client.release();
  }
});

router.delete("/:id", async (req, res) => {
  const id = String(req.params.id);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const existing = await client.query(`SELECT * FROM milk_collections WHERE id=$1 AND branch_id=$2`, [id, req.user!.branchId]);
    if (!existing.rows[0]) return res.status(404).json({ error: "Not found" });

    await adjustMilkStock(client, req.user!.branchId, req.user!.id, -Number(existing.rows[0].liters), id, "adjustment");
    await client.query(`DELETE FROM milk_collections WHERE id=$1`, [id]);
    await client.query("COMMIT");
    await logAudit(req, "milk_collection_deleted", "milk_collection", id);
    res.json({ success: true });
  } catch (err: unknown) {
    await client.query("ROLLBACK");
    res.status(400).json({ error: err instanceof Error ? err.message : "Delete failed" });
  } finally {
    client.release();
  }
});

export default router;
