"use strict";
/**
 * Country name to ISO 3166-1 alpha-2 code mapping
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCountryCode = getCountryCode;
exports.isValidCountryCode = isValidCountryCode;
exports.getCountryName = getCountryName;
const COUNTRY_CODES = {
    // Common countries
    'Turkey': 'TR',
    'United States': 'US',
    'USA': 'US',
    'Netherlands': 'NL',
    'Germany': 'DE',
    'United Kingdom': 'GB',
    'UK': 'GB',
    'France': 'FR',
    'Spain': 'ES',
    'Italy': 'IT',
    'Greece': 'GR',
    'Belgium': 'BE',
    'Portugal': 'PT',
    'China': 'CN',
    'Singapore': 'SG',
    'Japan': 'JP',
    'South Korea': 'KR',
    'Korea': 'KR',
    'India': 'IN',
    'United Arab Emirates': 'AE',
    'UAE': 'AE',
    'Egypt': 'EG',
    'South Africa': 'ZA',
    'Brazil': 'BR',
    'Australia': 'AU',
    'New Zealand': 'NZ',
    'Canada': 'CA',
    'Mexico': 'MX',
    'Malaysia': 'MY',
    'Thailand': 'TH',
    'Vietnam': 'VN',
    'Indonesia': 'ID',
    'Philippines': 'PH',
    'Israel': 'IL',
    'Saudi Arabia': 'SA',
    'Qatar': 'QA',
    'Kuwait': 'KW',
    'Oman': 'OM',
    'Bahrain': 'BH',
    'Poland': 'PL',
    'Romania': 'RO',
    'Bulgaria': 'BG',
    'Croatia': 'HR',
    'Slovenia': 'SI',
    'Czech Republic': 'CZ',
    'Slovakia': 'SK',
    'Hungary': 'HU',
    'Austria': 'AT',
    'Switzerland': 'CH',
    'Sweden': 'SE',
    'Norway': 'NO',
    'Denmark': 'DK',
    'Finland': 'FI',
    'Ireland': 'IE',
    'Iceland': 'IS',
    'Morocco': 'MA',
    'Tunisia': 'TN',
    'Algeria': 'DZ',
    'Libya': 'LY',
    'Kenya': 'KE',
    'Nigeria': 'NG',
    'Ghana': 'GH',
    'Tanzania': 'TZ',
    'Uganda': 'UG',
    'Ethiopia': 'ET',
    'Chile': 'CL',
    'Argentina': 'AR',
    'Peru': 'PE',
    'Colombia': 'CO',
    'Venezuela': 'VE',
    'Ecuador': 'EC',
    'Uruguay': 'UY',
    'Paraguay': 'PY',
};
/**
 * Get ISO 3166-1 alpha-2 country code from country name
 * @param countryName - Full country name or existing ISO code
 * @returns ISO alpha-2 code (e.g., "TR" for Turkey)
 */
function getCountryCode(countryName) {
    var _a;
    if (!countryName) {
        throw new Error('Country name is required');
    }
    const normalized = countryName.trim();
    // If it's already a 2-letter code, return uppercase
    if (normalized.length === 2) {
        return normalized.toUpperCase();
    }
    // Look up in mapping (case-insensitive)
    const code = COUNTRY_CODES[normalized] ||
        ((_a = Object.entries(COUNTRY_CODES).find(([name]) => name.toLowerCase() === normalized.toLowerCase())) === null || _a === void 0 ? void 0 : _a[1]);
    if (code) {
        return code;
    }
    // Fallback: take first 2 letters (not ideal but better than failing)
    console.warn(`Country code not found for: ${countryName}, using first 2 letters`);
    return normalized.substring(0, 2).toUpperCase();
}
/**
 * Validate if a country code exists in our mapping
 */
function isValidCountryCode(code) {
    return Object.values(COUNTRY_CODES).includes(code.toUpperCase());
}
/**
 * Get country name from ISO code
 */
function getCountryName(code) {
    var _a;
    return (_a = Object.entries(COUNTRY_CODES).find(([, c]) => c === code.toUpperCase())) === null || _a === void 0 ? void 0 : _a[0];
}
//# sourceMappingURL=countryMapper.js.map