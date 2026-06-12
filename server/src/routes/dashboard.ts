import { Router } from "express";
import { authenticate, requireOwner } from "../middleware/auth.js";
import { getDashboardMetrics } from "../services/calculations.js";
import { checkLowStockNotifications } from "../services/notifications.js";
import { getSalaryReminders, checkSalaryReminderNotifications } from "../services/salary.js";

const router = Router();

router.get("/", authenticate, requireOwner, async (req, res) => {
  const branchId = req.user!.branchId;
  const metrics = await getDashboardMetrics(branchId);
  let salaryReminders: Awaited<ReturnType<typeof getSalaryReminders>> = [];
  try {
    salaryReminders = await getSalaryReminders(branchId);
  } catch (err) {
    console.error("Salary reminders unavailable:", err);
  }
  void checkLowStockNotifications(branchId).catch(console.error);
  void checkSalaryReminderNotifications(branchId).catch(console.error);
  res.json({ ...metrics, salaryReminders });
});

export default router;
