



const DEFAULT_CURRENCY = 'USD';
const DEFAULT_LOCALE = 'en-US';







export const formatPrice = (amount: number | string, currency: string = DEFAULT_CURRENCY): string => {
  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  
  if (isNaN(numAmount)) {
    return '$0.00';
  }

  return new Intl.NumberFormat(DEFAULT_LOCALE, {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numAmount);
};







export const formatPriceNumber = (amount: number | string, decimals: number = 2): string => {
  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  
  if (isNaN(numAmount)) {
    return '0.00';
  }

  return numAmount.toFixed(decimals);
};







export const calculatePricePerHour = (totalPrice: number | string, hours: number): number => {
  const numPrice = typeof totalPrice === 'string' ? parseFloat(totalPrice) : totalPrice;
  
  if (isNaN(numPrice) || hours <= 0) {
    return 0;
  }

  return numPrice / hours;
};
