/**
 * Price/currency formatting utilities
 */

/**
 * Format a price/amount to currency string
 * @param amount - Price amount (number or string)
 * @param currency - Currency code (default: USD)
 * @returns Formatted price string (e.g., "$10.50")
 */
export const formatPrice = (amount: number | string, currency: string = 'USD'): string => {
  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  
  if (isNaN(numAmount)) {
    return '$0.00';
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numAmount);
};

/**
 * Format a price without currency symbol
 * @param amount - Price amount (number or string)
 * @param decimals - Number of decimal places (default: 2)
 * @returns Formatted price string (e.g., "10.50")
 */
export const formatPriceNumber = (amount: number | string, decimals: number = 2): string => {
  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  
  if (isNaN(numAmount)) {
    return '0.00';
  }

  return numAmount.toFixed(decimals);
};
