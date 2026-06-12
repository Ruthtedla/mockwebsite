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

export default router;
