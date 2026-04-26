export const qk = {
  profile: ["profile"] as const,
  sheets: ["sheets"] as const,
  categories: ["categories"] as const,
  transactions: (sheetId?: string) =>
    sheetId ? (["transactions", sheetId] as const) : (["transactions"] as const),
  transactionsAll: ["transactions"] as const,
};
