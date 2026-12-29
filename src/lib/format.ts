/**
 * Formats an amount in Bangladeshi Taka (BDT) with consistent grouping.
 */
export function formatBdt(amount: number): string {
  return `৳${amount.toLocaleString('en-BD')}`;
}

export function formatShortDate(dateInput: string | Date): string {
  return new Date(dateInput).toLocaleDateString();
}

export function formatDateTime(dateInput: string | Date): string {
  return new Date(dateInput).toLocaleString();
}

export function formatTimeOnly(dateInput: string | Date): string {
  return new Date(dateInput).toLocaleTimeString();
}
