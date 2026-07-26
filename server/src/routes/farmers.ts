import { Router } from "express";
import { z } from "zod";
import { query } from "../db/index.js";
import { authenticate, requireModule, requireOwner } from "../middleware/auth.js";
import { logAudit } from "../middleware/audit.js";
import { getFarmerBalance } from "../services/calculations.js";
import { roundMoney } from "../utils/payment.js";

const router = Router();
router.use(authenticate);

router.get("/", requireModule("farmers"), async (req, res) => {
  const farmers = await query(
    `SELECT * FROM farmers WHERE branch_id=$1 AND is_active=true ORDER BY farmer_name`,
    [req.user!.branchId]
  );
  const withBalances = await Promise.all(
    farmers.rows.map(async (f) => ({ ...f, ...(await getFarmerBalance(f.id)) }))
  );
  res.json(withBalances);
});

router.post("/collections", requireModule("milk-collection"), async (req, res) => {
  const schema = z.object({
    farmerId: z.string().uuid(),
    collectionDate: z.string(),
    liters: z.number().positive(),
    pricePerLiter: z.number().nonnegative(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });

  const totalAmount = roundMoney(parsed.data.liters * parsed.data.pricePerLiter);
  const client = await (await import("../db/index.js")).pool.connect();

  try {
    await client.query("BEGIN");
    const collection = await client.query(
      `INSERT INTO milk_collections (branch_id, farmer_id, collection_date, liters, price_per_liter, total_amount, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [req.user!.branchId, parsed.data.farmerId, parsed.data.collectionDate, parsed.data.liters, parsed.data.pricePerLiter, totalAmount, req.user!.id]
    );

    const milkUnits = roundMoney(parsed.data.liters / 0.5);
    const milkProduct = await client.query(
      `SELECT p.id FROM products p JOIN inventory i ON i.product_id = p.id
       WHERE p.branch_id=$1 AND p.is_milk=true AND p.is_active=true LIMIT 1`,
      [req.user!.branchId]
    );
    if (milkProduct.rows[0]) {
      await client.query(
        `UPDATE inventory SET current_stock = current_stock + $1, updated_by=$2, updated_at=NOW() WHERE product_id=$3`,
        [milkUnits, req.user!.id, milkProduct.rows[0].id]
      );
      await client.query(
        `INSERT INTO inventory_movements (branch_id, product_id, movement_type, quantity, reference_type, reference_id, created_by)
         VALUES ($1,$2,'purchase',$3,'milk_collection',$4,$5)`,
        [req.user!.branchId, milkProduct.rows[0].id, milkUnits, collection.rows[0].id, req.user!.id]
      );
    }

    await client.query("COMMIT");
    await logAudit(req, "milk_collection_created", "milk_collection", collection.rows[0].id);
    res.status(201).json(collection.rows[0]);
  } catch (err: unknown) {
    await client.query("ROLLBACK");
    const msg = err instanceof Error ? err.message : "Failed";
    if (msg.includes("unique")) return res.status(400).json({ error: "Farmer already has collection for this date" });
    res.status(500).json({ error: msg });
  } finally {
    client.release();
  }
});

router.post("/payments", requireModule("farmers"), async (req, res) => {
  const schema = z.object({
    farmerId: z.string().uuid(),
    paymentDate: z.string(),
    amount: z.number().positive(),
    notes: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });

  const result = await query(
    `INSERT INTO farmer_payments (branch_id, farmer_id, payment_date, amount, notes, created_by)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [req.user!.branchId, parsed.data.farmerId, parsed.data.paymentDate, parsed.data.amount, parsed.data.notes ?? null, req.user!.id]
  );
  await logAudit(req, "farmer_payment_created", "farmer_payment", result.rows[0].id);
  res.status(201).json(result.rows[0]);
});

router.get("/:id/statement", requireModule("farmers"), async (req, res) => {
  const id = String(req.params.id);
  const data = await query(`SELECT * FROM farmers WHERE id=$1`, [id]);
  if (!data.rows[0]) return res.status(404).json({ error: "Not found" });
  const balance = await getFarmerBalance(id);
  const collections = await query(`SELECT * FROM milk_collections WHERE farmer_id=$1 ORDER BY collection_date`, [id]);
  const payments = await query(`SELECT * FROM farmer_payments WHERE farmer_id=$1 ORDER BY payment_date`, [id]);
  res.json({ farmer: data.rows[0], balance, collections: collections.rows, payments: payments.rows });
});

router.get("/:id", requireModule("farmers"), async (req, res) => {
  const id = String(req.params.id);
  const farmer = await query(`SELECT * FROM farmers WHERE id=$1 AND branch_id=$2`, [id, req.user!.branchId]);
  if (!farmer.rows[0]) return res.status(404).json({ error: "Farmer not found" });

  const collections = await query(
    `SELECT * FROM milk_collections WHERE farmer_id=$1 ORDER BY collection_date DESC`,
    [id]
  );
  const payments = await query(
    `SELECT * FROM farmer_payments WHERE farmer_id=$1 ORDER BY payment_date DESC`,
    [id]
  );
  const balance = await getFarmerBalance(id);
  res.json({ farmer: farmer.rows[0], collections: collections.rows, payments: payments.rows, balance });
});

router.post("/", requireModule("farmers"), async (req, res) => {
  const schema = z.object({ farmerName: z.string().min(2), phone: z.string().optional(), address: z.string().optional() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });

  const result = await query(
    `INSERT INTO farmers (branch_id, farmer_name, phone, address, created_by)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [req.user!.branchId, parsed.data.farmerName, parsed.data.phone ?? null, parsed.data.address ?? null, req.user!.id]
  );
  await logAudit(req, "farmer_created", "farmer", result.rows[0].id);
  res.status(201).json(result.rows[0]);
});

router.patch("/:id", requireModule("farmers"), async (req, res) => {
  const schema = z.object({
    farmerName: z.string().min(2).optional(),
    phone: z.string().optional(),
    address: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });

  const id = String(req.params.id);
  const result = await query(
    `UPDATE farmers SET farmer_name=COALESCE($1,farmer_name), phone=COALESCE($2,phone), address=COALESCE($3,address), updated_by=$4, updated_at=NOW()
     WHERE id=$5 AND branch_id=$6 AND is_active=true RETURNING *`,
    [parsed.data.farmerName ?? null, parsed.data.phone ?? null, parsed.data.address ?? null, req.user!.id, id, req.user!.branchId]
  );
  if (!result.rows[0]) return res.status(404).json({ error: "Farmer not found" });
  await logAudit(req, "farmer_updated", "farmer", id);
  res.json(result.rows[0]);
});

router.delete("/:id", requireOwner, async (req, res) => {
  const id = String(req.params.id);
  await query(`UPDATE farmers SET is_active=false, updated_by=$1 WHERE id=$2 AND branch_id=$3`, [req.user!.id, id, req.user!.branchId]);
  await logAudit(req, "farmer_deactivated", "farmer", id);
  res.json({ success: true });
});

export default router;
