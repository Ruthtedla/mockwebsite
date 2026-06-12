import { query } from "../db/index.js";

export async function createNotification(
  branchId: string,
  type: string,
  title: string,
  message: string,
  userId?: string | null
) {
  await query(
    `INSERT INTO notifications (branch_id, user_id, type, title, message) VALUES ($1,$2,$3,$4,$5)`,
    [branchId, userId ?? null, type, title, message]
  );
}

export async function checkLowStockNotifications(branchId: string) {
  const low = await query<{ product_name: string; current_stock: string; low_stock_threshold: string }>(
    `SELECT p.product_name, i.current_stock, i.low_stock_threshold
     FROM inventory i JOIN products p ON p.id = i.product_id
     WHERE i.branch_id = $1 AND p.is_active = true
       AND i.current_stock <= i.low_stock_threshold`,
    [branchId]
  );

  for (const row of low.rows) {
    const title = `Low stock: ${row.product_name}`;
    const existing = await query(
      `SELECT id FROM notifications WHERE branch_id=$1 AND type='low_stock' AND title=$2 AND created_at::date = CURRENT_DATE`,
      [branchId, title]
    );
    if (existing.rows[0]) continue;

    await createNotification(
      branchId,
      "low_stock",
      title,
      `${row.product_name} has only ${row.current_stock} units left (threshold: ${row.low_stock_threshold}).`
    );
  }
}
