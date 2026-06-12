import bcrypt from "bcryptjs";
import { pool } from "./index.js";

const DEFAULT_MODULES = [
  "dashboard",
  "farmers",
  "milk-collection",
  "products",
  "inventory",
  "customers",
  "sales",
  "expenses",
  "damaged",
  "returned-milk",
];

async function seed() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const branch = await client.query(
      `INSERT INTO branches (name, code, address)
       VALUES ('Main Branch', 'MAIN', 'Addis Ababa, Ethiopia')
       ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`
    );
    const branchId = branch.rows[0].id;

    const passwordHash = await bcrypt.hash("password123", 12);

    const owner = await client.query(
      `INSERT INTO users (branch_id, full_name, email, phone, password_hash, role, status, allowed_modules)
       VALUES ($1, 'Business Owner', 'owner@maleda.et', '+251921261683', $2, 'owner', 'active', '{}')
       ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash
       RETURNING id`,
      [branchId, passwordHash]
    );
    const ownerId = owner.rows[0].id;

    await client.query(
      `INSERT INTO users (branch_id, full_name, email, phone, password_hash, role, status, allowed_modules, created_by)
       VALUES ($1, 'Abebe Employee', 'employee@maleda.et', '+251922000000', $2, 'employee', 'active', $3, $4)
       ON CONFLICT (email) DO NOTHING`,
      [branchId, passwordHash, DEFAULT_MODULES, ownerId]
    );

    const employeeUser = await client.query(`SELECT id FROM users WHERE email = 'employee@maleda.et'`);
    if (employeeUser.rows[0]) {
      await client.query(
        `INSERT INTO employees (branch_id, user_id, full_name, phone, email, position, hire_date, salary, salary_payment_status, created_by)
         VALUES ($1, $2, 'Abebe Employee', '+251922000000', 'employee@maleda.et', 'Sales Clerk', CURRENT_DATE, 8500, 'unpaid', $3)
         ON CONFLICT DO NOTHING`,
        [branchId, employeeUser.rows[0].id, ownerId]
      );
    }

    const categories = ["Electricity", "Water", "Salaries", "Transport", "Repairs", "Equipment Purchase", "Maintenance", "Other"];
    for (const name of categories) {
      await client.query(
        `INSERT INTO expense_categories (branch_id, name, created_by) VALUES ($1, $2, $3) ON CONFLICT (branch_id, name) DO NOTHING`,
        [branchId, name, ownerId]
      );
    }

    const products = [
      { name: "Milk 500ml", price: 35, unit: "unit", is_milk: true },
      { name: "Mango Yogurt", price: 45, unit: "cup", is_milk: false },
      { name: "Strawberry Yogurt", price: 45, unit: "cup", is_milk: false },
      { name: "Blueberry Yogurt", price: 45, unit: "cup", is_milk: false },
      { name: "Butter", price: 450, unit: "kg", is_milk: false },
      { name: "Ayib", price: 280, unit: "kg", is_milk: false },
    ];

    for (const p of products) {
      const prod = await client.query(
        `INSERT INTO products (branch_id, product_name, selling_price, unit, is_milk, created_by)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT DO NOTHING RETURNING id`,
        [branchId, p.name, p.price, p.unit, p.is_milk, ownerId]
      );
      if (prod.rows[0]) {
        await client.query(
          `INSERT INTO inventory (branch_id, product_id, current_stock, low_stock_threshold)
           VALUES ($1, $2, $3, 20) ON CONFLICT (product_id) DO NOTHING`,
          [branchId, prod.rows[0].id, p.is_milk ? 0 : 50]
        );
      }
    }

    // Ensure products exist for inventory if re-seeding
    const existingProducts = await client.query(`SELECT id, is_milk FROM products WHERE branch_id = $1`, [branchId]);
    for (const p of existingProducts.rows) {
      await client.query(
        `INSERT INTO inventory (branch_id, product_id, current_stock, low_stock_threshold)
         VALUES ($1, $2, $3, 20) ON CONFLICT (product_id) DO NOTHING`,
        [branchId, p.id, p.is_milk ? 0 : 50]
      );
    }

    const farmers = [
      { name: "Tadesse Bekele", phone: "+251911111111", address: "Debre Zeit" },
      { name: "Almaz Hailu", phone: "+251911111112", address: "Bishoftu" },
      { name: "Getachew Milk Farm", phone: "+251911111113", address: "Modjo" },
    ];
    for (const f of farmers) {
      await client.query(
        `INSERT INTO farmers (branch_id, farmer_name, phone, address, created_by)
         VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING`,
        [branchId, f.name, f.phone, f.address, ownerId]
      );
    }

    const customers = [
      { name: "Bole Mini Market", phone: "+251933111111", type: "shop", address: "Bole, Addis Ababa" },
      { name: "Mercato Distributors", phone: "+251933222222", type: "distributor", address: "Mercato" },
    ];
    for (const c of customers) {
      await client.query(
        `INSERT INTO customers (branch_id, customer_name, phone, address, customer_type, created_by)
         VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING`,
        [branchId, c.name, c.phone, c.address, c.type, ownerId]
      );
    }

    await client.query("COMMIT");
    console.log("Seed complete!");
    console.log("\nDemo accounts (password: password123):");
    console.log("  owner@maleda.et    - Owner (full access)");
    console.log("  employee@maleda.et - Employee (form access)");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
