import { CURRENCY } from '../constants';

/**
 * Utility functions for formatting currency values in Pakistani Rupees (PKR)
 */

export const formatCurrency = (amount: number): string => {
  return `${CURRENCY.SYMBOL} ${amount.toLocaleString()}`;
};

export const formatCurrencyCompact = (amount: number): string => {
  if (amount >= 1000000) {
    return `${CURRENCY.SYMBOL} ${(amount / 1000000).toFixed(1)}M`;
  } else if (amount >= 1000) {
    return `${CURRENCY.SYMBOL} ${(amount / 1000).toFixed(1)}K`;
  }
  return `${CURRENCY.SYMBOL} ${amount.toLocaleString()}`;
};

export const parseCurrency = (currencyString: string): number => {
  // Remove PKR prefix and commas, then parse to number
  const regex = new RegExp(`${CURRENCY.SYMBOL}\\s?|,`, 'g');
  return parseFloat(currencyString.replace(regex, '')) || 0;
};

export const formatCurrencyInput = (value: string): string => {
  // Remove non-numeric characters except decimal point
  const numericValue = value.replace(/[^\d.]/g, '');
  const number = parseFloat(numericValue);
  
  if (isNaN(number)) return '';
  return number.toLocaleString();
};