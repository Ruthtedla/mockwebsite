import { Router } from "express";
import { z } from "zod";
import { query, pool } from "../db/index.js";
import { authenticate, requireModule } from "../middleware/auth.js";
import { logAudit } from "../middleware/audit.js";
import { checkLowStockNotifications } from "../services/notifications.js";

const router = Router();
router.use(authenticate, requireModule("inventory"));

router.get("/", async (req, res) => {
  const result = await query(
    `SELECT p.product_name, p.unit, p.selling_price, i.*
     FROM inventory i JOIN products p ON p.id = i.product_id
     WHERE i.branch_id = $1 AND p.is_active = true ORDER BY p.product_name`,
    [req.user!.branchId]
  );
  res.json(result.rows);
});

router.post("/adjust", async (req, res) => {
  const schema = z.object({
    productId: z.string().uuid(),
    action: z.enum(["add", "remove"]),
    quantity: z.number().positive(),
    notes: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const inv = await client.query(`SELECT current_stock FROM inventory WHERE product_id=$1 AND branch_id=$2 FOR UPDATE`, [parsed.data.productId, req.user!.branchId]);
    if (!inv.rows[0]) return res.status(404).json({ error: "Product not in inventory" });

    const current = Number(inv.rows[0].current_stock);
    const delta = parsed.data.action === "add" ? parsed.data.quantity : -parsed.data.quantity;
    const newStock = current + delta;
    if (newStock < 0) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "Insufficient stock. Cannot go negative." });
    }

    await client.query(`UPDATE inventory SET current_stock=$1, updated_by=$2, updated_at=NOW() WHERE product_id=$3`, [newStock, req.user!.id, parsed.data.productId]);
    await client.query(
      `INSERT INTO inventory_movements (branch_id, product_id, movement_type, quantity, notes, created_by)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [req.user!.branchId, parsed.data.productId, parsed.data.action, parsed.data.quantity, parsed.data.notes ?? null, req.user!.id]
    );
    await client.query("COMMIT");
    await logAudit(req, "inventory_adjusted", "inventory", parsed.data.productId, { action: parsed.data.action, quantity: parsed.data.quantity });
    void checkLowStockNotifications(req.user!.branchId).catch(console.error);
    res.json({ currentStock: newStock });
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
});

export default router;
