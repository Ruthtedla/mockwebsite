export type UserRole = "owner" | "employee";

export interface User {
  id: string;
  branchId: string;
  fullName: string;
  email: string;
  role: UserRole;
  status: string;
  allowedModules: string[];
}

export interface DashboardMetrics {
  today: { milkPurchased: number; milkCost: number; salesRevenue: number; expenses: number };
  month: {
    milkPurchased: number; milkCost: number; revenue: number; expenses: number;
    packagingCost: number; damagedLoss: number; returnedMilkLiters: number; netProfit: number;
  };
  kpis: {
    totalMilkPurchasedMonth: number; totalSalesRevenueMonth: number;
    totalOwedToFarmers: number; totalCustomerOutstanding: number; netProfitMonth: number;
  };
  stock: { product_name: string; current_stock: string; unit: string; low_stock_threshold: string }[];
  lowStockAlerts: { product_name: string; current_stock: string; unit: string }[];
  damagedProductsMonth: number;
  charts: { label: string; revenue: number; expenses: number; profit: number; milkLiters: number }[];
  salaryReminders: {
    employeeId: string;
    fullName: string;
    salary: number;
    dueDate: string;
    daysUntil: number;
    urgency: "overdue" | "tomorrow" | "week" | "soon";
    paymentStatus: string;
  }[];
}
