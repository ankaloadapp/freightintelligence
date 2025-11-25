/**
 * Port Mapping Utility
 *
 * Maps city names to their nearest major port UN/LOCODE
 * UN/LOCODE = United Nations Code for Trade and Transport Locations
 * Format: 2-letter country code + 3-letter location code
 */

interface Port {
  code: string;        // UN/LOCODE
  name: string;        // Port name
  city: string;        // City name
  country: string;     // Country name
  countryCode: string; // 2-letter country code
}

/**
 * Major ports database
 * This is a subset - in production, you'd want a complete database
 */
const MAJOR_PORTS: Port[] = [
  // Turkey
  { code: 'TRIZM', name: 'Izmir Port', city: 'İzmir', country: 'Turkey', countryCode: 'TR' }, // İzmir is primary
  { code: 'TRIST', name: 'Istanbul Port', city: 'Istanbul', country: 'Turkey', countryCode: 'TR' },
  { code: 'TRMER', name: 'Mersin Port', city: 'Mersin', country: 'Turkey', countryCode: 'TR' },
  { code: 'TRALI', name: 'Aliaga Port', city: 'Aliaga', country: 'Turkey', countryCode: 'TR' },
  { code: 'TRIZC', name: 'Izmit Port', city: 'Izmit', country: 'Turkey', countryCode: 'TR' },

  // Netherlands
  { code: 'NLRTM', name: 'Rotterdam Port', city: 'Rotterdam', country: 'Netherlands', countryCode: 'NL' },
  { code: 'NLAMS', name: 'Amsterdam Port', city: 'Amsterdam', country: 'Netherlands', countryCode: 'NL' },

  // Germany
  { code: 'DEHAM', name: 'Hamburg Port', city: 'Hamburg', country: 'Germany', countryCode: 'DE' },
  { code: 'DEBRE', name: 'Bremen Port', city: 'Bremen', country: 'Germany', countryCode: 'DE' },

  // United Kingdom
  { code: 'GBFXT', name: 'Felixstowe Port', city: 'Felixstowe', country: 'United Kingdom', countryCode: 'GB' },
  { code: 'GBLGP', name: 'London Gateway Port', city: 'London', country: 'United Kingdom', countryCode: 'GB' },
  { code: 'GBSOU', name: 'Southampton Port', city: 'Southampton', country: 'United Kingdom', countryCode: 'GB' },
  { code: 'GBTIL', name: 'Tilbury Port', city: 'Tilbury', country: 'United Kingdom', countryCode: 'GB' },

  // United States
  { code: 'USNYC', name: 'New York Port', city: 'New York', country: 'United States', countryCode: 'US' },
  { code: 'USLAX', name: 'Los Angeles Port', city: 'Los Angeles', country: 'United States', countryCode: 'US' },
  { code: 'USSEA', name: 'Seattle Port', city: 'Seattle', country: 'United States', countryCode: 'US' },
  { code: 'USHOU', name: 'Houston Port', city: 'Houston', country: 'United States', countryCode: 'US' },
  { code: 'USMIA', name: 'Miami Port', city: 'Miami', country: 'United States', countryCode: 'US' },

  // China
  { code: 'CNSHA', name: 'Shanghai Port', city: 'Shanghai', country: 'China', countryCode: 'CN' },
  { code: 'CNSHK', name: 'Shekou Port', city: 'Shenzhen', country: 'China', countryCode: 'CN' },
  { code: 'CNNBO', name: 'Ningbo Port', city: 'Ningbo', country: 'China', countryCode: 'CN' },
  { code: 'CNQIN', name: 'Qingdao Port', city: 'Qingdao', country: 'China', countryCode: 'CN' },

  // Singapore
  { code: 'SGSIN', name: 'Singapore Port', city: 'Singapore', country: 'Singapore', countryCode: 'SG' },

  // United Arab Emirates
  { code: 'AEJEA', name: 'Jebel Ali Port', city: 'Dubai', country: 'United Arab Emirates', countryCode: 'AE' },

  // Spain
  { code: 'ESVLC', name: 'Valencia Port', city: 'Valencia', country: 'Spain', countryCode: 'ES' },
  { code: 'ESBCN', name: 'Barcelona Port', city: 'Barcelona', country: 'Spain', countryCode: 'ES' },
  { code: 'ESALG', name: 'Algeciras Port', city: 'Algeciras', country: 'Spain', countryCode: 'ES' },

  // France
  { code: 'FRMRS', name: 'Marseille Port', city: 'Marseille', country: 'France', countryCode: 'FR' },
  { code: 'FRLEH', name: 'Le Havre Port', city: 'Le Havre', country: 'France', countryCode: 'FR' },

  // Italy
  { code: 'ITGOA', name: 'Genoa Port', city: 'Genoa', country: 'Italy', countryCode: 'IT' },
  { code: 'ITNAP', name: 'Naples Port', city: 'Naples', country: 'Italy', countryCode: 'IT' },

  // Belgium
  { code: 'BEANR', name: 'Antwerp Port', city: 'Antwerp', country: 'Belgium', countryCode: 'BE' },

  // Greece
  { code: 'GRPIR', name: 'Piraeus Port', city: 'Athens', country: 'Greece', countryCode: 'GR' },

  // Egypt
  { code: 'EGALY', name: 'Alexandria Port', city: 'Alexandria', country: 'Egypt', countryCode: 'EG' },
  { code: 'EGPSD', name: 'Port Said Port', city: 'Port Said', country: 'Egypt', countryCode: 'EG' },

  // India
  { code: 'INNSA', name: 'Nhava Sheva Port', city: 'Mumbai', country: 'India', countryCode: 'IN' },
  { code: 'INMAA', name: 'Chennai Port', city: 'Chennai', country: 'India', countryCode: 'IN' },

  // South Korea
  { code: 'KRPUS', name: 'Busan Port', city: 'Busan', country: 'South Korea', countryCode: 'KR' },

  // Japan
  { code: 'JPTYO', name: 'Tokyo Port', city: 'Tokyo', country: 'Japan', countryCode: 'JP' },
  { code: 'JPYOK', name: 'Yokohama Port', city: 'Yokohama', country: 'Japan', countryCode: 'JP' },

  // Australia
  { code: 'AUSYD', name: 'Sydney Port', city: 'Sydney', country: 'Australia', countryCode: 'AU' },
  { code: 'AUMEL', name: 'Melbourne Port', city: 'Melbourne', country: 'Australia', countryCode: 'AU' },

  // Brazil
  { code: 'BRSSZ', name: 'Santos Port', city: 'Santos', country: 'Brazil', countryCode: 'BR' },

  // South Africa
  { code: 'ZADUR', name: 'Durban Port', city: 'Durban', country: 'South Africa', countryCode: 'ZA' },
  { code: 'ZACPT', name: 'Cape Town Port', city: 'Cape Town', country: 'South Africa', countryCode: 'ZA' },

  // Russia
  { code: 'RULED', name: 'St. Petersburg Port', city: 'St. Petersburg', country: 'Russia', countryCode: 'RU' },
  { code: 'RUNVS', name: 'Novorossiysk Port', city: 'Novorossiysk', country: 'Russia', countryCode: 'RU' },
  { code: 'RUVVO', name: 'Vladivostok Port', city: 'Vladivostok', country: 'Russia', countryCode: 'RU' },
  { code: 'RUMOW', name: 'Moscow Inland Terminal', city: 'Moscow', country: 'Russia', countryCode: 'RU' },

  // Canada
  { code: 'CAVAN', name: 'Vancouver Port', city: 'Vancouver', country: 'Canada', countryCode: 'CA' },
  { code: 'CATOR', name: 'Toronto Port', city: 'Toronto', country: 'Canada', countryCode: 'CA' },
  { code: 'CAHAL', name: 'Halifax Port', city: 'Halifax', country: 'Canada', countryCode: 'CA' },

  // Mexico
  { code: 'MXVER', name: 'Veracruz Port', city: 'Veracruz', country: 'Mexico', countryCode: 'MX' },
  { code: 'MXZLO', name: 'Manzanillo Port', city: 'Manzanillo', country: 'Mexico', countryCode: 'MX' },

  // Poland
  { code: 'PLGDY', name: 'Gdynia Port', city: 'Gdynia', country: 'Poland', countryCode: 'PL' },
  { code: 'PLGDN', name: 'Gdansk Port', city: 'Gdansk', country: 'Poland', countryCode: 'PL' },

  // Sweden
  { code: 'SEGOT', name: 'Gothenburg Port', city: 'Gothenburg', country: 'Sweden', countryCode: 'SE' },

  // Norway
  { code: 'NOOSL', name: 'Oslo Port', city: 'Oslo', country: 'Norway', countryCode: 'NO' },

  // Denmark
  { code: 'DKCPH', name: 'Copenhagen Port', city: 'Copenhagen', country: 'Denmark', countryCode: 'DK' },

  // Finland
  { code: 'FIHEL', name: 'Helsinki Port', city: 'Helsinki', country: 'Finland', countryCode: 'FI' },

  // Romania
  { code: 'ROCND', name: 'Constanta Port', city: 'Constanta', country: 'Romania', countryCode: 'RO' },

  // Ukraine
  { code: 'UAODS', name: 'Odessa Port', city: 'Odessa', country: 'Ukraine', countryCode: 'UA' },

  // Portugal
  { code: 'PTLIS', name: 'Lisbon Port', city: 'Lisbon', country: 'Portugal', countryCode: 'PT' },
  { code: 'PTLEI', name: 'Leixões Port', city: 'Porto', country: 'Portugal', countryCode: 'PT' },

  // Morocco
  { code: 'MACAS', name: 'Casablanca Port', city: 'Casablanca', country: 'Morocco', countryCode: 'MA' },

  // Israel
  { code: 'ILHFA', name: 'Haifa Port', city: 'Haifa', country: 'Israel', countryCode: 'IL' },
  { code: 'ILASH', name: 'Ashdod Port', city: 'Ashdod', country: 'Israel', countryCode: 'IL' },

  // Saudi Arabia
  { code: 'SAJED', name: 'Jeddah Port', city: 'Jeddah', country: 'Saudi Arabia', countryCode: 'SA' },
  { code: 'SADAM', name: 'Dammam Port', city: 'Dammam', country: 'Saudi Arabia', countryCode: 'SA' },

  // Thailand
  { code: 'THBKK', name: 'Bangkok Port', city: 'Bangkok', country: 'Thailand', countryCode: 'TH' },

  // Malaysia
  { code: 'MYPKG', name: 'Port Klang', city: 'Kuala Lumpur', country: 'Malaysia', countryCode: 'MY' },

  // Vietnam
  { code: 'VNSGN', name: 'Ho Chi Minh Port', city: 'Ho Chi Minh City', country: 'Vietnam', countryCode: 'VN' },
  { code: 'VNHPH', name: 'Haiphong Port', city: 'Haiphong', country: 'Vietnam', countryCode: 'VN' },

  // Indonesia
  { code: 'IDJKT', name: 'Jakarta Port', city: 'Jakarta', country: 'Indonesia', countryCode: 'ID' },

  // Philippines
  { code: 'PHMNL', name: 'Manila Port', city: 'Manila', country: 'Philippines', countryCode: 'PH' },

  // Pakistan
  { code: 'PKKHI', name: 'Karachi Port', city: 'Karachi', country: 'Pakistan', countryCode: 'PK' },

  // Bangladesh
  { code: 'BDCGP', name: 'Chittagong Port', city: 'Chittagong', country: 'Bangladesh', countryCode: 'BD' },

  // Sri Lanka
  { code: 'LKCMB', name: 'Colombo Port', city: 'Colombo', country: 'Sri Lanka', countryCode: 'LK' },

  // Argentina
  { code: 'ARBUE', name: 'Buenos Aires Port', city: 'Buenos Aires', country: 'Argentina', countryCode: 'AR' },

  // Chile
  { code: 'CLVAP', name: 'Valparaiso Port', city: 'Valparaiso', country: 'Chile', countryCode: 'CL' },
  { code: 'CLSAI', name: 'San Antonio Port', city: 'San Antonio', country: 'Chile', countryCode: 'CL' },

  // Peru
  { code: 'PECLL', name: 'Callao Port', city: 'Lima', country: 'Peru', countryCode: 'PE' },

  // Colombia
  { code: 'COBUN', name: 'Buenaventura Port', city: 'Buenaventura', country: 'Colombia', countryCode: 'CO' },

  // Ecuador
  { code: 'ECGYE', name: 'Guayaquil Port', city: 'Guayaquil', country: 'Ecuador', countryCode: 'EC' },

  // Panama
  { code: 'PAPTY', name: 'Panama Port', city: 'Panama City', country: 'Panama', countryCode: 'PA' },

  // Jamaica
  { code: 'JMKIN', name: 'Kingston Port', city: 'Kingston', country: 'Jamaica', countryCode: 'JM' },

  // New Zealand
  { code: 'NZAKL', name: 'Auckland Port', city: 'Auckland', country: 'New Zealand', countryCode: 'NZ' },

  // Nigeria
  { code: 'NGLOS', name: 'Lagos Port', city: 'Lagos', country: 'Nigeria', countryCode: 'NG' },

  // Kenya
  { code: 'KEMBA', name: 'Mombasa Port', city: 'Mombasa', country: 'Kenya', countryCode: 'KE' },
];

/**
 * Normalize city name for comparison (handles Turkish and other special characters)
 */
function normalizeForComparison(text: string): string {
  return text
    .trim()
    .toLowerCase()
    // Turkish character normalization
    .replace(/İ/g, 'i')  // Turkish capital I with dot
    .replace(/ı/g, 'i')  // Turkish lowercase i without dot
    .replace(/ğ/g, 'g')  // Turkish g with breve
    .replace(/ü/g, 'u')  // u with diaeresis
    .replace(/ş/g, 's')  // s with cedilla
    .replace(/ö/g, 'o')  // o with diaeresis
    .replace(/ç/g, 'c'); // c with cedilla
}

/**
 * Find nearest port for a given city
 */
export function findNearestPort(cityName: string, countryName?: string): Port | null {
  const normalizedCity = normalizeForComparison(cityName);
  const normalizedCountry = countryName ? normalizeForComparison(countryName) : undefined;

  // Try exact city match first
  let port = MAJOR_PORTS.find(p =>
    normalizeForComparison(p.city) === normalizedCity &&
    (!normalizedCountry || normalizeForComparison(p.country).includes(normalizedCountry))
  );

  if (port) return port;

  // Try partial city match
  port = MAJOR_PORTS.find(p =>
    normalizeForComparison(p.city).includes(normalizedCity) &&
    (!normalizedCountry || normalizeForComparison(p.country).includes(normalizedCountry))
  );

  if (port) return port;

  // Try country match only - return first port in that country
  if (normalizedCountry) {
    port = MAJOR_PORTS.find(p =>
      normalizeForComparison(p.country).includes(normalizedCountry)
    );
  }

  return port || null;
}

/**
 * Get port by UN/LOCODE
 */
export function getPortByCode(code: string): Port | null {
  return MAJOR_PORTS.find(p => p.code === code.toUpperCase()) || null;
}

/**
 * Search ports by query (name, city, or country)
 */
export function searchPorts(query: string): Port[] {
  const normalizedQuery = query.trim().toLowerCase();

  return MAJOR_PORTS.filter(p =>
    p.name.toLowerCase().includes(normalizedQuery) ||
    p.city.toLowerCase().includes(normalizedQuery) ||
    p.country.toLowerCase().includes(normalizedQuery) ||
    p.code.toLowerCase().includes(normalizedQuery)
  );
}

/**
 * Get all ports for a country
 */
export function getPortsByCountry(countryName: string): Port[] {
  const normalized = countryName.trim().toLowerCase();
  return MAJOR_PORTS.filter(p =>
    p.country.toLowerCase().includes(normalized)
  );
}

/**
 * Get port location for carrier API
 */
export interface PortLocation {
  unlocode: string;
  portName: string;
  city: string;
  country: string;
  countryCode: string;
  hasPreCarriage: boolean;  // Is this door-to-port?
  hasOnCarriage: boolean;   // Is this port-to-door?
}

/**
 * Convert form data to port locations for carrier APIs
 */
export function getPortLocation(
  cityName: string,
  countryName: string,
  address: string,
  isOrigin: boolean,
  includeInland: boolean
): PortLocation | null {
  const port = findNearestPort(cityName, countryName);

  if (!port) {
    return null;
  }

  // If they provided a specific address different from the port city,
  // we need inland transport (pre-carriage or on-carriage)
  const needsInlandTransport = address &&
    !address.toLowerCase().includes(port.city.toLowerCase()) &&
    includeInland;

  return {
    unlocode: port.code,
    portName: port.name,
    city: port.city,
    country: port.country,
    countryCode: port.countryCode,
    hasPreCarriage: isOrigin && needsInlandTransport,
    hasOnCarriage: !isOrigin && needsInlandTransport,
  };
}

/**
 * Format port location for display
 */
export function formatPortLocation(location: PortLocation): string {
  let result = `${location.portName} (${location.unlocode})`;

  if (location.hasPreCarriage) {
    result += ' + Pre-carriage';
  }

  if (location.hasOnCarriage) {
    result += ' + On-carriage';
  }

  return result;
}
