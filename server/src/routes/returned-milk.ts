import { Router } from "express";
import { z } from "zod";
import { query } from "../db/index.js";
import { authenticate, requireModule } from "../middleware/auth.js";
import { logAudit } from "../middleware/audit.js";

const router = Router();
router.use(authenticate, requireModule("returned-milk"));

router.get("/", async (req, res) => {
  const result = await query(
    `SELECT * FROM returned_milk WHERE branch_id=$1 ORDER BY return_date DESC`,
    [req.user!.branchId]
  );
  res.json(result.rows);
});

router.post("/", async (req, res) => {
  const schema = z.object({
    customerId: z.string().uuid().optional(),
    customerName: z.string().min(2),
    returnDate: z.string(),
    litersReturned: z.number().positive(),
    reason: z.string().optional(),
    notes: z.string().optional(),
    photoUrl: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });

  const result = await query(
    `INSERT INTO returned_milk (branch_id, customer_id, customer_name, return_date, liters_returned, reason, notes, photo_url, recorded_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [req.user!.branchId, parsed.data.customerId ?? null, parsed.data.customerName, parsed.data.returnDate, parsed.data.litersReturned, parsed.data.reason ?? null, parsed.data.notes ?? null, parsed.data.photoUrl ?? null, req.user!.id]
  );
  await logAudit(req, "returned_milk_created", "returned_milk", result.rows[0].id);
  res.status(201).json(result.rows[0]);
});

router.patch("/:id", async (req, res) => {
  const schema = z.object({
    customerName: z.string().min(2).optional(),
    returnDate: z.string().optional(),
    litersReturned: z.number().positive().optional(),
    reason: z.string().optional(),
    notes: z.string().optional(),
    photoUrl: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });

  const id = String(req.params.id);
  const result = await query(
    `UPDATE returned_milk SET customer_name=COALESCE($1,customer_name), return_date=COALESCE($2,return_date),
     liters_returned=COALESCE($3,liters_returned), reason=COALESCE($4,reason), notes=COALESCE($5,notes), photo_url=COALESCE($6,photo_url)
     WHERE id=$7 AND branch_id=$8 RETURNING *`,
    [parsed.data.customerName ?? null, parsed.data.returnDate ?? null, parsed.data.litersReturned ?? null, parsed.data.reason ?? null, parsed.data.notes ?? null, parsed.data.photoUrl ?? null, id, req.user!.branchId]
  );
  if (!result.rows[0]) return res.status(404).json({ error: "Not found" });
  await logAudit(req, "returned_milk_updated", "returned_milk", id);
  res.json(result.rows[0]);
});

router.delete("/:id", async (req, res) => {
  const id = String(req.params.id);
  await query(`DELETE FROM returned_milk WHERE id=$1 AND branch_id=$2`, [id, req.user!.branchId]);
  await logAudit(req, "returned_milk_deleted", "returned_milk", id);
  res.json({ success: true });
});

export default router;
