import { Router } from "express";
import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { query } from "../db/index.js";
import { authenticate, requireOwner } from "../middleware/auth.js";
import { getDashboardMetrics } from "../services/calculations.js";

const router = Router();
router.use(authenticate, requireOwner);

function parseDateRange(req: { query: Record<string, unknown> }) {
  const start = (req.query.start as string) || new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10);
  const end = (req.query.end as string) || new Date().toISOString().slice(0, 10);
  return { start, end };
}

router.get("/daily", async (req, res) => {
  const date = (req.query.date as string) || new Date().toISOString().slice(0, 10);
  const branchId = req.user!.branchId;

  const [milk, sales, expenses, returned, damaged] = await Promise.all([
    query(`SELECT COALESCE(SUM(liters),0) as liters, COALESCE(SUM(total_amount),0) as cost FROM milk_collections WHERE branch_id=$1 AND collection_date=$2`, [branchId, date]),
    query(`SELECT COALESCE(SUM(total_amount),0) as revenue FROM sales WHERE branch_id=$1 AND sale_date=$2`, [branchId, date]),
    query(`SELECT COALESCE(SUM(amount),0) as total FROM expenses WHERE branch_id=$1 AND expense_date=$2`, [branchId, date]),
    query(`SELECT COALESCE(SUM(liters_returned),0) as liters FROM returned_milk WHERE branch_id=$1 AND return_date=$2`, [branchId, date]),
    query(`SELECT COALESCE(SUM(loss_value),0) as loss FROM damaged_products WHERE branch_id=$1 AND damage_date=$2`, [branchId, date]),
  ]);

  const revenue = Number(sales.rows[0]?.revenue ?? 0);
  const milkCost = Number(milk.rows[0]?.cost ?? 0);
  const expTotal = Number(expenses.rows[0]?.total ?? 0);
  const damagedLoss = Number(damaged.rows[0]?.loss ?? 0);
  const profit = revenue - milkCost - expTotal - damagedLoss;

  res.json({
    date,
    milkPurchased: Number(milk.rows[0]?.liters ?? 0),
    milkCost,
    sales: revenue,
    expenses: expTotal,
    returnedMilk: Number(returned.rows[0]?.liters ?? 0),
    damagedLoss,
    profit,
  });
});

router.get("/weekly.xlsx", async (req, res) => {
  const { start, end } = parseDateRange(req);
  const branchId = req.user!.branchId;
  const metrics = await getDashboardMetrics(branchId);

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Weekly Report");
  sheet.addRow(["Maleda Dairy Weekly Report", `${start} to ${end}`]);
  sheet.addRow([]);
  sheet.addRow(["Milk Purchased (L)", metrics.month.milkPurchased]);
  sheet.addRow(["Revenue", metrics.month.revenue]);
  sheet.addRow(["Expenses", metrics.month.expenses]);
  sheet.addRow(["Net Profit", metrics.month.netProfit]);
  sheet.addRow([]);
  sheet.addRow(["Returned Milk (L)", metrics.month.returnedMilkLiters]);
  sheet.addRow(["Damaged Loss", metrics.month.damagedLoss]);

  const sales = await query(`SELECT * FROM sales WHERE branch_id=$1 AND sale_date BETWEEN $2 AND $3`, [branchId, start, end]);
  sheet.addRow([]);
  sheet.addRow(["Sales"]);
  sheet.addRow(["Order", "Date", "Total", "Paid", "Status"]);
  sales.rows.forEach((s) => sheet.addRow([s.order_number, s.sale_date, s.total_amount, s.amount_paid, s.payment_status]));

  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", `attachment; filename=weekly-report-${end}.xlsx`);
  await workbook.xlsx.write(res);
  res.end();
});

router.get("/monthly.pdf", async (req, res) => {
  const month = Number(req.query.month) || new Date().getMonth() + 1;
  const year = Number(req.query.year) || new Date().getFullYear();
  const metrics = await getDashboardMetrics(req.user!.branchId);

  const doc = new PDFDocument({ margin: 50 });
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename=monthly-report-${year}-${month}.pdf`);
  doc.pipe(res);

  const logoPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../assets/maleda-banner.png");
  if (fs.existsSync(logoPath)) {
    doc.image(logoPath, 50, 40, { width: 140 });
    doc.moveDown(4);
  }
  doc.fontSize(20).text("Maleda Dairy — Monthly Report", { align: "center" });
  doc.moveDown();
  doc.fontSize(10).text("Natural & Farm Fresh Milk · maledamilk@gmail.com", { align: "center" });
  doc.moveDown();
  doc.fontSize(12).text(`Period: ${month}/${year}`);
  doc.moveDown();
  doc.text(`Milk Purchased: ${metrics.month.milkPurchased} L`);
  doc.text(`Revenue: ${metrics.month.revenue.toFixed(2)} ETB`);
  doc.text(`Expenses: ${metrics.month.expenses.toFixed(2)} ETB`);
  doc.text(`Packaging Cost: ${metrics.month.packagingCost.toFixed(2)} ETB`);
  doc.text(`Damaged Loss: ${metrics.month.damagedLoss.toFixed(2)} ETB`);
  doc.text(`Returned Milk: ${metrics.month.returnedMilkLiters} L`);
  doc.moveDown();
  doc.fontSize(14).text(`Net Profit: ${metrics.month.netProfit.toFixed(2)} ETB`, { underline: true });
  doc.moveDown();
  doc.text(`Owed to Farmers: ${metrics.kpis.totalOwedToFarmers.toFixed(2)} ETB`);
  doc.text(`Customer Outstanding: ${metrics.kpis.totalCustomerOutstanding.toFixed(2)} ETB`);
  doc.end();
});

router.get("/farmers", async (req, res) => {
  const result = await query(
    `SELECT f.farmer_name, f.phone,
            COALESCE(SUM(mc.total_amount),0) as total_owed,
            COALESCE((SELECT SUM(amount) FROM farmer_payments fp WHERE fp.farmer_id=f.id),0) as total_paid
     FROM farmers f
     LEFT JOIN milk_collections mc ON mc.farmer_id=f.id
     WHERE f.branch_id=$1 AND f.is_active=true
     GROUP BY f.id ORDER BY f.farmer_name`,
    [req.user!.branchId]
  );
  res.json(result.rows.map((r) => ({ ...r, balance: Number(r.total_owed) - Number(r.total_paid) })));
});

router.get("/customers", async (req, res) => {
  const result = await query(
    `SELECT c.customer_name, c.customer_type,
            COALESCE(SUM(s.total_amount),0) as total_purchases,
            COALESCE(SUM(s.amount_paid),0) as total_paid
     FROM customers c LEFT JOIN sales s ON s.customer_id=c.id
     WHERE c.branch_id=$1 AND c.is_active=true GROUP BY c.id ORDER BY c.customer_name`,
    [req.user!.branchId]
  );
  res.json(result.rows.map((r) => ({ ...r, balance: Number(r.total_purchases) - Number(r.total_paid) })));
});

export default router;
