export function formatZAR(amount: number | null | undefined): string {
  if (amount == null) return "R0";
  return `R${amount.toLocaleString("en-ZA", { maximumFractionDigits: 2 })}`;
}
