export type WalletType = "cash" | "bank" | "ewallet" | "savings";
export type TransactionType = "income" | "expense" | "transfer";
export type CategoryType = "income" | "expense";
export type SavingsContributionType = "deposit" | "withdraw";
export type UserRole = "admin" | "member";

export interface UserRoleRecord {
  user_id: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface AdminUserSummary {
  user_id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  role: UserRole;
  registered_at: string;
}

export interface AdminDashboardStats {
  total_users: number;
  admin_count: number;
  member_count: number;
  today_users: number;
  month_users: number;
  growth: {
    month: string;
    new_users: number;
    total_users: number;
  }[];
}

export interface AdminUsersPage {
  users: AdminUserSummary[];
  total: number;
  page: number;
  page_size: number;
}

export interface Profile {
  id: string;
  full_name: string;
  avatar_url: string | null;
  hide_balances: boolean;
  created_at: string;
  updated_at: string;
}

export interface Wallet {
  id: string;
  user_id: string;
  name: string;
  type: WalletType;
  initial_balance: number;
  current_balance: number;
  color: string;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  type: CategoryType;
  color: string;
  is_default: boolean;
  created_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  type: TransactionType;
  amount: number;
  category_id: string | null;
  wallet_id: string;
  destination_wallet_id: string | null;
  transaction_date: string;
  note: string | null;
  created_at: string;
  updated_at: string;
  category?: Category | null;
  wallet?: Wallet | null;
  destination_wallet?: Wallet | null;
}

export interface SavingsGoal {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  deadline: string | null;
  is_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface SavingsContribution {
  id: string;
  user_id: string;
  goal_id: string;
  wallet_id: string | null;
  type: SavingsContributionType;
  amount: number;
  contribution_date: string;
  note: string | null;
  created_at: string;
  goal?: SavingsGoal | null;
  wallet?: Wallet | null;
}

export const WALLET_TYPE_LABELS: Record<WalletType, string> = {
  cash: "Uang Tunai",
  bank: "Rekening Bank",
  ewallet: "E-Wallet",
  savings: "Tabungan",
};

export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  income: "Pemasukan",
  expense: "Pengeluaran",
  transfer: "Transfer",
};
