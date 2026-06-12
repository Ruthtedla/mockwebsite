import { query } from "../db/index.js";
import { createNotification } from "./notifications.js";

type EmployeeRow = {
  id: string;
  full_name: string;
  salary: string | null;
  salary_payment_status: string;
  salary_paid_date: string | null;
  hire_date: string | null;
  created_at: string;
};

export type SalaryReminder = {
  employeeId: string;
  fullName: string;
  salary: number;
  dueDate: string;
  daysUntil: number;
  urgency: "overdue" | "tomorrow" | "week" | "soon";
  paymentStatus: string;
};

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function addMonths(dateStr: string, months: number): string {
  const d = new Date(`${dateStr}T12:00:00`);
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

function daysBetween(from: string, to: string): number {
  const a = new Date(`${from}T12:00:00`);
  const b = new Date(`${to}T12:00:00`);
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

export function computeSalaryDueDate(emp: EmployeeRow): string | null {
  if (!emp.salary || Number(emp.salary) <= 0) return null;

  const today = todayStr();
  const anchor = emp.salary_paid_date || emp.hire_date || String(emp.created_at).slice(0, 10);

  if (emp.salary_payment_status === "paid") {
    let due = addMonths(emp.salary_paid_date || anchor, 1);
    while (due <= today) due = addMonths(due, 1);
    return due;
  }

  // Unpaid — salary owed for the period after last payment (or from hire date)
  if (emp.salary_paid_date) return addMonths(emp.salary_paid_date, 1);

  let due = addMonths(anchor, 1);
  while (addMonths(due, 1) <= today) due = addMonths(due, 1);
  return due;
}

export function buildSalaryReminder(emp: EmployeeRow): SalaryReminder | null {
  const dueDate = computeSalaryDueDate(emp);
  if (!dueDate) return null;

  const today = todayStr();
  const daysUntil = daysBetween(today, dueDate);
  let urgency: SalaryReminder["urgency"] = "soon";
  if (daysUntil < 0) urgency = "overdue";
  else if (daysUntil <= 1) urgency = "tomorrow";
  else if (daysUntil <= 7) urgency = "week";

  return {
    employeeId: emp.id,
    fullName: emp.full_name,
    salary: Number(emp.salary),
    dueDate,
    daysUntil,
    urgency,
    paymentStatus: emp.salary_payment_status,
  };
}

export async function getSalaryReminders(branchId: string): Promise<SalaryReminder[]> {
  const result = await query<EmployeeRow>(
    `SELECT id, full_name, salary, salary_payment_status, salary_paid_date, hire_date, created_at
     FROM employees WHERE branch_id=$1 AND status='active' AND salary IS NOT NULL AND salary > 0
     ORDER BY full_name`,
    [branchId]
  );

  return result.rows
    .map(buildSalaryReminder)
    .filter((r): r is SalaryReminder => r !== null && r.daysUntil <= 7)
    .sort((a, b) => a.daysUntil - b.daysUntil);
}

export async function checkSalaryReminderNotifications(branchId: string) {
  const result = await query<EmployeeRow>(
    `SELECT id, full_name, salary, salary_payment_status, salary_paid_date, hire_date, created_at
     FROM employees WHERE branch_id=$1 AND status='active' AND salary IS NOT NULL AND salary > 0`,
    [branchId]
  );

  for (const emp of result.rows) {
    const reminder = buildSalaryReminder(emp);
    if (!reminder || reminder.daysUntil < 0) continue;

    if (reminder.daysUntil !== 7 && reminder.daysUntil !== 1) continue;

    const label = reminder.daysUntil === 7 ? "in 7 days" : "tomorrow";
    const title = `Salary due ${label}: ${emp.full_name}`;
    const existing = await query(
      `SELECT id FROM notifications WHERE branch_id=$1 AND type='salary_reminder' AND title=$2 AND created_at::date = CURRENT_DATE`,
      [branchId, title]
    );
    if (existing.rows[0]) continue;

    await createNotification(
      branchId,
      "salary_reminder",
      title,
      `${emp.full_name}'s salary of ${reminder.salary} ETB is due on ${reminder.dueDate} (${label}).`
    );
  }
}
