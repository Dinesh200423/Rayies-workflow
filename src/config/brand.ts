// The ONLY place the product name lives. Rename here and everything follows.
export const BRAND = {
  name: "ADVIO",
  tagline: "One Platform. Every Team. Complete Control.",
  orderPrefix: "ADV",
} as const;

export const orderId = (year: number, n: number) =>
  `${BRAND.orderPrefix}-${year}-${String(n).padStart(3, "0")}`;
