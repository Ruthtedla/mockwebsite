import { query } from "../db/index.js";

function monthRange(year: number, month: number) {
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0);
  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
  };
}

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export async function getDashboardMetrics(branchId: string) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const { start, end } = monthRange(year, month);
  const today = todayStr();

  const [
    milkMonth,
    milkToday,
    salesMonth,
    salesToday,
    farmerOwed,
    customerOwed,
    expensesMonth,
    expensesToday,
    damagedMonth,
    returnedMonth,
    stock,
    lowStock,
    packaging,
  ] = await Promise.all([
    query<{ total: string }>(
      `SELECT COALESCE(SUM(total_amount),0) as total, COALESCE(SUM(liters),0) as liters
       FROM milk_collections WHERE branch_id=$1 AND collection_date BETWEEN $2 AND $3`,
      [branchId, start, end]
    ),
    query<{ total: string; liters: string }>(
      `SELECT COALESCE(SUM(total_amount),0) as total, COALESCE(SUM(liters),0) as liters
       FROM milk_collections WHERE branch_id=$1 AND collection_date=$2`,
      [branchId, today]
    ),
    query<{ total: string }>(
      `SELECT COALESCE(SUM(total_amount),0) as total FROM sales WHERE branch_id=$1 AND sale_date BETWEEN $2 AND $3`,
      [branchId, start, end]
    ),
    query<{ total: string }>(
      `SELECT COALESCE(SUM(total_amount),0) as total FROM sales WHERE branch_id=$1 AND sale_date=$2`,
      [branchId, today]
    ),
    query<{ balance: string }>(
      `SELECT COALESCE(SUM(mc.total_amount),0) - COALESCE(SUM(fp.amount),0) as balance
       FROM farmers f
       LEFT JOIN milk_collections mc ON mc.farmer_id = f.id AND mc.branch_id = f.branch_id
       LEFT JOIN farmer_payments fp ON fp.farmer_id = f.id AND fp.branch_id = f.branch_id
       WHERE f.branch_id = $1 AND f.is_active = true`,
      [branchId]
    ),
    query<{ balance: string }>(
      `SELECT COALESCE(SUM(s.total_amount),0) - COALESCE(SUM(s.amount_paid),0) as balance
       FROM sales s WHERE s.branch_id = $1`,
      [branchId]
    ),
    query<{ total: string }>(
      `SELECT COALESCE(SUM(amount),0) as total FROM expenses WHERE branch_id=$1 AND expense_date BETWEEN $2 AND $3`,
      [branchId, start, end]
    ),
    query<{ total: string }>(
      `SELECT COALESCE(SUM(amount),0) as total FROM expenses WHERE branch_id=$1 AND expense_date=$2`,
      [branchId, today]
    ),
    query<{ total: string; loss: string }>(
      `SELECT COALESCE(SUM(quantity),0) as total, COALESCE(SUM(loss_value),0) as loss
       FROM damaged_products WHERE branch_id=$1 AND damage_date BETWEEN $2 AND $3`,
      [branchId, start, end]
    ),
    query<{ liters: string }>(
      `SELECT COALESCE(SUM(liters_returned),0) as liters FROM returned_milk
       WHERE branch_id=$1 AND return_date BETWEEN $2 AND $3`,
      [branchId, start, end]
    ),
    query(
      `SELECT p.product_name, i.current_stock, p.unit, i.low_stock_threshold
       FROM inventory i JOIN products p ON p.id = i.product_id
       WHERE i.branch_id = $1 AND p.is_active = true ORDER BY p.product_name`,
      [branchId]
    ),
    query(
      `SELECT p.product_name, i.current_stock, p.unit
       FROM inventory i JOIN products p ON p.id = i.product_id
       WHERE i.branch_id = $1 AND i.current_stock <= i.low_stock_threshold AND p.is_active = true`,
      [branchId]
    ),
    query(
      `SELECT * FROM packaging_costs WHERE branch_id=$1 AND month=$2 AND year=$3`,
      [branchId, month, year]
    ),
  ]);

  const milkPurchaseMonth = Number(milkMonth.rows[0]?.total ?? 0);
  const milkLitersMonth = Number((milkMonth.rows[0] as { liters?: string })?.liters ?? 0);
  const revenueMonth = Number(salesMonth.rows[0]?.total ?? 0);
  const revenueToday = Number(salesToday.rows[0]?.total ?? 0);
  const expensesMonthTotal = Number(expensesMonth.rows[0]?.total ?? 0);
  const expensesTodayTotal = Number(expensesToday.rows[0]?.total ?? 0);
  const damagedLoss = Number(damagedMonth.rows[0]?.loss ?? 0);
  const packagingCost = packaging.rows[0]
    ? Number(packaging.rows[0].plastic_wrap_cost) + Number(packaging.rows[0].yogurt_cup_cost)
    : 0;

  const totalExpenses =
    milkPurchaseMonth + expensesMonthTotal + damagedLoss + packagingCost;

  const netProfitMonth = revenueMonth - totalExpenses;

  // Monthly chart data (last 6 months)
  const chartResult = await query(
    `SELECT TO_CHAR(d, 'Mon') as label,
            EXTRACT(MONTH FROM d)::int as month,
            EXTRACT(YEAR FROM d)::int as year
     FROM generate_series(
       date_trunc('month', CURRENT_DATE) - interval '5 months',
       date_trunc('month', CURRENT_DATE),
       interval '1 month'
     ) d`
  );

  const charts = [];
  for (const row of chartResult.rows) {
    const r = monthRange(row.year, row.month);
    const [rev, exp, milk] = await Promise.all([
      query<{ t: string }>(
        `SELECT COALESCE(SUM(total_amount),0) as t FROM sales WHERE branch_id=$1 AND sale_date BETWEEN $2 AND $3`,
        [branchId, r.start, r.end]
      ),
      query<{ t: string }>(
        `SELECT COALESCE(SUM(amount),0) as t FROM expenses WHERE branch_id=$1 AND expense_date BETWEEN $2 AND $3`,
        [branchId, r.start, r.end]
      ),
      query<{ t: string }>(
        `SELECT COALESCE(SUM(liters),0) as t FROM milk_collections WHERE branch_id=$1 AND collection_date BETWEEN $2 AND $3`,
        [branchId, r.start, r.end]
      ),
    ]);
    const revenue = Number(rev.rows[0]?.t ?? 0);
    const expenseBase = Number(exp.rows[0]?.t ?? 0);
    charts.push({
      label: row.label,
      revenue,
      expenses: expenseBase,
      profit: revenue - expenseBase,
      milkLiters: Number(milk.rows[0]?.t ?? 0),
    });
  }

  return {
    today: {
      milkPurchased: Number(milkToday.rows[0]?.liters ?? 0),
      milkCost: Number(milkToday.rows[0]?.total ?? 0),
      salesRevenue: revenueToday,
      expenses: expensesTodayTotal,
    },
    month: {
      milkPurchased: milkLitersMonth,
      milkCost: milkPurchaseMonth,
      revenue: revenueMonth,
      expenses: expensesMonthTotal,
      packagingCost,
      damagedLoss,
      returnedMilkLiters: Number(returnedMonth.rows[0]?.liters ?? 0),
      netProfit: netProfitMonth,
    },
    kpis: {
      totalMilkPurchasedMonth: milkLitersMonth,
      totalSalesRevenueMonth: revenueMonth,
      totalOwedToFarmers: Number(farmerOwed.rows[0]?.balance ?? 0),
      totalCustomerOutstanding: Number(customerOwed.rows[0]?.balance ?? 0),
      netProfitMonth,
    },
    stock: stock.rows,
    lowStockAlerts: lowStock.rows,
    damagedProductsMonth: Number(damagedMonth.rows[0]?.total ?? 0),
    charts,
  };
}

export async function getFarmerBalance(farmerId: string) {
  const owed = await query<{ total: string; liters: string }>(
    `SELECT COALESCE(SUM(total_amount),0) as total, COALESCE(SUM(liters),0) as liters FROM milk_collections WHERE farmer_id=$1`,
    [farmerId]
  );
  const paid = await query<{ total: string }>(
    `SELECT COALESCE(SUM(amount),0) as total FROM farmer_payments WHERE farmer_id=$1`,
    [farmerId]
  );
  const totalOwed = Number(owed.rows[0]?.total ?? 0);
  const totalPaid = Number(paid.rows[0]?.total ?? 0);
  const balance = totalOwed - totalPaid;
  let status: "paid" | "partially_paid" | "unpaid" = "unpaid";
  if (balance <= 0) status = "paid";
  else if (totalPaid > 0) status = "partially_paid";

  return {
    totalLiters: Number(owed.rows[0]?.liters ?? 0),
    totalOwed,
    totalPaid,
    balance,
    paymentStatus: status,
  };
}

export async function getCustomerBalance(customerId: string) {
  const purchases = await query<{ total: string }>(
    `SELECT COALESCE(SUM(total_amount),0) as total FROM sales WHERE customer_id=$1`,
    [customerId]
  );
  const paid = await query<{ total: string }>(
    `SELECT COALESCE(SUM(amount),0) as total FROM customer_payments WHERE customer_id=$1`,
    [customerId]
  );
  const totalPurchases = Number(purchases.rows[0]?.total ?? 0);
  const totalPaid = Number(paid.rows[0]?.total ?? 0);
  const balance = totalPurchases - totalPaid;
  let status: "paid" | "partially_paid" | "unpaid" = "unpaid";
  if (balance <= 0) status = "paid";
  else if (totalPaid > 0) status = "partially_paid";

  return { totalPurchases, totalPaid, balance, paymentStatus: status };
}
