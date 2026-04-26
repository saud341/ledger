export type Currency = string;

export type TxKind = "expense" | "income";

export interface Profile {
  id: string;
  email: string | null;
  currency: Currency;
  created_at: string;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  icon: string;
  color: string;
  kind: "expense" | "income" | "both";
  sort_order: number;
  created_at: string;
}

export interface Sheet {
  id: string;
  user_id: string;
  name: string;
  color: string;
  archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  sheet_id: string;
  category_id: string | null;
  kind: TxKind;
  amount_cents: number;
  note: string | null;
  occurred_at: string;
  created_at: string;
  updated_at: string;
}

export interface Database {
  public: {
    Tables: {
      profiles: { Row: Profile; Insert: Partial<Profile> & { id: string }; Update: Partial<Profile> };
      categories: {
        Row: Category;
        Insert: Omit<Category, "id" | "created_at"> & { id?: string; created_at?: string };
        Update: Partial<Category>;
      };
      sheets: {
        Row: Sheet;
        Insert: Omit<Sheet, "id" | "created_at" | "updated_at"> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Sheet>;
      };
      transactions: {
        Row: Transaction;
        Insert: Omit<Transaction, "id" | "created_at" | "updated_at"> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Transaction>;
      };
    };
  };
}
