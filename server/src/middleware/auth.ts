import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { query } from "../db/index.js";
import type { AuthUser } from "../types/index.js";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret";

export function signToken(user: AuthUser) {
  return jwt.sign(
    {
      id: user.id,
      branchId: user.branchId,
      role: user.role,
      email: user.email,
    },
    JWT_SECRET,
    { expiresIn: (process.env.JWT_EXPIRES_IN || "7d") as jwt.SignOptions["expiresIn"] }
  );
}

export async function authenticate(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Authentication required" });
  }

  try {
    const token = header.slice(7);
    const payload = jwt.verify(token, JWT_SECRET) as { id: string };

    const result = await query(
      `SELECT id, branch_id, full_name, email, role, status, allowed_modules
       FROM users WHERE id = $1`,
      [payload.id]
    );

    const user = result.rows[0];
    if (!user || user.status !== "active") {
      return res.status(401).json({ error: "Account inactive or not found" });
    }

    req.user = {
      id: user.id,
      branchId: user.branch_id,
      fullName: user.full_name,
      email: user.email,
      role: user.role,
      status: user.status,
      allowedModules: user.allowed_modules || [],
    };
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

export function requireOwner(req: Request, res: Response, next: NextFunction) {
  if (req.user?.role !== "owner") {
    return res.status(403).json({ error: "Owner access required" });
  }
  next();
}

export function requireModule(module: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.user?.role === "owner") return next();
    if (req.user?.allowedModules?.includes(module)) return next();
    return res.status(403).json({ error: `Access denied to module: ${module}` });
  };
}
