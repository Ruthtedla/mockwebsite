import { Router } from "express";
import { z } from "zod";
import { query } from "../db/index.js";
import { authenticate, requireOwner } from "../middleware/auth.js";
import { logAudit } from "../middleware/audit.js";

const router = Router();
router.use(authenticate, requireOwner);

router.get("/", async (req, res) => {
  const result = await query(`SELECT * FROM packaging_costs WHERE branch_id=$1 ORDER BY year DESC, month DESC`, [req.user!.branchId]);
  res.json(result.rows);
});

router.post("/", async (req, res) => {
  const schema = z.object({
    month: z.number().int().min(1).max(12),
    year: z.number().int(),
    plasticWrapCost: z.number().nonnegative(),
    yogurtCupCost: z.number().nonnegative(),
    totalMilkUnitsProduced: z.number().nonnegative(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });

  const result = await query(
    `INSERT INTO packaging_costs (branch_id, month, year, plastic_wrap_cost, yogurt_cup_cost, total_milk_units_produced, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7)
     ON CONFLICT (branch_id, month, year) DO UPDATE SET
       plastic_wrap_cost=EXCLUDED.plastic_wrap_cost,
       yogurt_cup_cost=EXCLUDED.yogurt_cup_cost,
       total_milk_units_produced=EXCLUDED.total_milk_units_produced
     RETURNING *`,
    [req.user!.branchId, parsed.data.month, parsed.data.year, parsed.data.plasticWrapCost, parsed.data.yogurtCupCost, parsed.data.totalMilkUnitsProduced, req.user!.id]
  );
  await logAudit(req, "packaging_cost_saved", "packaging_cost", result.rows[0].id);
  res.status(201).json(result.rows[0]);
});

router.patch("/:id", async (req, res) => {
  const schema = z.object({
    month: z.number().int().min(1).max(12).optional(),
    year: z.number().int().optional(),
    plasticWrapCost: z.number().nonnegative().optional(),
    yogurtCupCost: z.number().nonnegative().optional(),
    totalMilkUnitsProduced: z.number().nonnegative().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });

  const id = String(req.params.id);
  const result = await query(
    `UPDATE packaging_costs SET
       month=COALESCE($1,month), year=COALESCE($2,year),
       plastic_wrap_cost=COALESCE($3,plastic_wrap_cost), yogurt_cup_cost=COALESCE($4,yogurt_cup_cost),
       total_milk_units_produced=COALESCE($5,total_milk_units_produced)
     WHERE id=$6 AND branch_id=$7 RETURNING *`,
    [parsed.data.month ?? null, parsed.data.year ?? null, parsed.data.plasticWrapCost ?? null, parsed.data.yogurtCupCost ?? null, parsed.data.totalMilkUnitsProduced ?? null, id, req.user!.branchId]
  );
  if (!result.rows[0]) return res.status(404).json({ error: "Not found" });
  await logAudit(req, "packaging_cost_updated", "packaging_cost", id);
  res.json(result.rows[0]);
});

router.delete("/:id", async (req, res) => {
  const id = String(req.params.id);
  await query(`DELETE FROM packaging_costs WHERE id=$1 AND branch_id=$2`, [id, req.user!.branchId]);
  await logAudit(req, "packaging_cost_deleted", "packaging_cost", id);
  res.json({ success: true });
});

export default router;
