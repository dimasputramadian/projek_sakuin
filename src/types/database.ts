export type WalletType = "cash" | "bank" | "ewallet" | "savings";
export type TransactionType = "income" | "expense" | "transfer";
export type CategoryType = "income" | "expense";
export type SavingsContributionType = "deposit" | "withdraw";
export type BudgetStatus = "safe" | "warning" | "full" | "over";
export type UserRole = "admin" | "member";
export type FeedbackCategory =
  | "feature_request"
  | "bug_report"
  | "ui_ux"
  | "other";
export type FeedbackStatus =
  | "pending"
  | "reviewed"
  | "in_progress"
  | "resolved";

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

export interface FeedbackRecord {
  id: string;
  user_id: string;
  rating: number;
  category: FeedbackCategory;
  message: string;
  status: FeedbackStatus;
  created_at: string;
  updated_at: string;
}

export interface AdminFeedbackSummary extends FeedbackRecord {
  user_name: string;
  user_email: string;
  admin_note: string | null;
  reviewed_at: string | null;
}

export interface AdminFeedbackPage {
  feedback: AdminFeedbackSummary[];
  total: number;
  page: number;
  page_size: number;
}

export interface AdminFeedbackStats {
  total: number;
  average_rating: number;
  pending: number;
  reviewed: number;
  in_progress: number;
  resolved: number;
  rating_counts: Record<"1" | "2" | "3" | "4" | "5", number>;
}

export interface AnalyticsDailyPoint {
  date: string;
  page_views: number;
  unique_visitors: number;
  active_users: number;
}

export interface AnalyticsMonthlyPoint {
  month: string;
  page_views: number;
  unique_visitors: number;
}

export interface AnalyticsPopularPage {
  path: string;
  page_views: number;
  unique_visitors: number;
}

export interface AnalyticsActiveUser {
  user_id: string;
  full_name: string;
  email: string;
  role: UserRole;
  last_active_at: string;
  page_views: number;
}

export interface AdminAnalyticsData {
  period_days: number;
  total_page_views: number;
  period_page_views: number;
  unique_visitors: number;
  active_users: number;
  guest_page_views: number;
  authenticated_page_views: number;
  unique_guests: number;
  unique_authenticated: number;
  daily: AnalyticsDailyPoint[];
  monthly: AnalyticsMonthlyPoint[];
  popular_pages: AnalyticsPopularPage[];
  active_registered_users: AnalyticsActiveUser[];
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

export interface Budget {
  id: string;
  user_id: string;
  category_id: string;
  month_start: string;
  limit_amount: number;
  created_at: string;
  updated_at: string;
  category?: Category | null;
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
