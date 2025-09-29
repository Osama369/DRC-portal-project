/*
 * Application constants for Digital Rashan Card
 */

// Currency settings
export const CURRENCY = {
  CODE: 'PKR',
  SYMBOL: 'PKR',
  NAME: 'Pakistani Rupee',
  DECIMAL_PLACES: 2,
} as const;

// Subsidy settings
export const SUBSIDY = {
  DEFAULT_MONTHLY_QUOTA: 5000,
  MIN_QUOTA: 1000,
  MAX_QUOTA: 25000,
  RATES: {
    WHEAT: 0.30,     // 30% subsidy on wheat
    RICE: 0.25,      // 25% subsidy on rice
    OIL: 0.20,       // 20% subsidy on oil
    SUGAR: 0.35,     // 35% subsidy on sugar
    PULSES: 0.28,    // 28% subsidy on pulses
    OTHER: 0.15,     // 15% subsidy on other items
  }
} as const;

// Application settings
export const APP = {
  NAME: 'Digital Rashan Card',
  DESCRIPTION: 'Government-funded digital rashan card program',
  VERSION: '1.0.0',
  SUPPORT_EMAIL: 'support@umeedbazaar.pk',
  SUPPORT_PHONE: '+92-300-UMEED-00',
} as const;

// Location settings for Pakistan
export const LOCATION = {
  DEFAULT_COUNTRY: 'Pakistan',
  DEFAULT_CITY: 'Karachi',
  COORDINATES: {
    KARACHI: { lat: 24.8607, lng: 67.0011 },
    LAHORE: { lat: 31.5497, lng: 74.3436 },
    ISLAMABAD: { lat: 33.6844, lng: 73.0479 },
  }
} as const;