import { Router } from "express";
import { query } from "../db/index.js";
import { authenticate } from "../middleware/auth.js";

const router = Router();
router.use(authenticate);

router.get("/", async (req, res) => {
  const result = await query(
    `SELECT * FROM notifications
     WHERE branch_id = $1 AND (user_id IS NULL OR user_id = $2)
     ORDER BY created_at DESC LIMIT 50`,
    [req.user!.branchId, req.user!.id]
  );
  res.json(result.rows);
});

router.get("/unread-count", async (req, res) => {
  const result = await query<{ count: string }>(
    `SELECT COUNT(*)::text as count FROM notifications
     WHERE branch_id = $1 AND (user_id IS NULL OR user_id = $2) AND is_read = false`,
    [req.user!.branchId, req.user!.id]
  );
  res.json({ count: Number(result.rows[0]?.count ?? 0) });
});

router.patch("/read-all", async (req, res) => {
  await query(
    `UPDATE notifications SET is_read = true
     WHERE branch_id = $1 AND (user_id IS NULL OR user_id = $2) AND is_read = false`,
    [req.user!.branchId, req.user!.id]
  );
  res.json({ success: true });
});

router.patch("/:id/read", async (req, res) => {
  await query(
    `UPDATE notifications SET is_read = true
     WHERE id = $1 AND branch_id = $2 AND (user_id IS NULL OR user_id = $3)`,
    [req.params.id, req.user!.branchId, req.user!.id]
  );
  res.json({ success: true });
});

export default router;
