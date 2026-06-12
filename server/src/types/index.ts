export type UserRole = "owner" | "employee";

export interface AuthUser {
  id: string;
  branchId: string;
  fullName: string;
  email: string;
  role: UserRole;
  status: string;
  allowedModules: string[];
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export type PaymentStatus = "paid" | "partially_paid" | "unpaid";
