const COUNTRY_CURRENCY_RULES = [
  { keywords: ['india', 'mumbai', 'delhi', 'bangalore', 'bengaluru', 'chennai', 'kolkata', 'hyderabad', 'pune'], code: 'INR', symbol: '₹' },
  { keywords: ['united kingdom', 'uk', 'london', 'manchester', 'birmingham', 'edinburgh', 'england', 'scotland'], code: 'GBP', symbol: '£' },
  { keywords: ['japan', 'tokyo', 'osaka', 'kyoto', 'yokohama'], code: 'JPY', symbol: '¥' },
  { keywords: ['france', 'paris', 'germany', 'berlin', 'munich', 'italy', 'rome', 'milan', 'spain', 'madrid', 'barcelona', 'netherlands', 'amsterdam', 'portugal', 'ireland', 'austria', 'belgium', 'euro'], code: 'EUR', symbol: '€' },
  { keywords: ['australia', 'sydney', 'melbourne', 'brisbane', 'perth'], code: 'AUD', symbol: 'A$' },
  { keywords: ['canada', 'toronto', 'vancouver', 'montreal'], code: 'CAD', symbol: 'C$' },
  { keywords: ['singapore'], code: 'SGD', symbol: 'S$' },
  { keywords: ['uae', 'dubai', 'abu dhabi'], code: 'AED', symbol: 'AED ' },
  { keywords: ['united states', 'usa', 'new york', 'los angeles', 'chicago', 'san francisco', 'boston', 'seattle', 'austin'], code: 'USD', symbol: '$' },
]

export function getCurrencyForLocation(locationText = '') {
  const normalized = locationText.toLowerCase()
  for (const rule of COUNTRY_CURRENCY_RULES) {
    if (rule.keywords.some((kw) => normalized.includes(kw))) {
      return { code: rule.code, symbol: rule.symbol }
    }
  }
  return { code: 'USD', symbol: '$' }
}
