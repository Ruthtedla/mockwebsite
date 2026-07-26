import express from "express";
import cors from "cors";
import path from "path";
import dotenv from "dotenv";
import { fileURLToPath } from "url";

import authRoutes from "./routes/auth.js";
import userRoutes from "./routes/users.js";
import farmerRoutes from "./routes/farmers.js";
import productRoutes from "./routes/products.js";
import inventoryRoutes from "./routes/inventory.js";
import customerRoutes from "./routes/customers.js";
import salesRoutes from "./routes/sales.js";
import expenseRoutes from "./routes/expenses.js";
import packagingRoutes from "./routes/packaging.js";
import damagedRoutes from "./routes/damaged.js";
import returnedMilkRoutes from "./routes/returned-milk.js";
import employeeRoutes from "./routes/employees.js";
import dashboardRoutes from "./routes/dashboard.js";
import reportRoutes from "./routes/reports.js";
import uploadRoutes from "./routes/upload.js";
import milkCollectionRoutes from "./routes/milk-collections.js";
import notificationRoutes from "./routes/notifications.js";
import publicRoutes from "./routes/public.js";

dotenv.config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../.env") });
dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173", credentials: true }));
app.use(express.json());
app.use("/uploads", express.static(path.resolve(process.env.UPLOAD_DIR || "./uploads")));

app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "Maleda Dairy API" }));
app.use("/api/public", publicRoutes);

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/farmers", farmerRoutes);
app.use("/api/products", productRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/sales", salesRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/packaging", packagingRoutes);
app.use("/api/damaged", damagedRoutes);
app.use("/api/returned-milk", returnedMilkRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/milk-collections", milkCollectionRoutes);
app.use("/api/notifications", notificationRoutes);

// Serve React app in production
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(__dirname, "../../client/dist");
if (process.env.NODE_ENV === "production") {
  app.use(express.static(clientDist));
  app.get("*", (_req, res) => res.sendFile(path.join(clientDist, "index.html")));
}

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`Maleda API running on http://localhost:${PORT}`);
  if (process.env.NODE_ENV === "production") console.log(`Serving client from ${clientDist}`);
});
