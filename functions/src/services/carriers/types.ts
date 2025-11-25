/**
 * Common types used across all carrier API clients
 */

export interface QuoteRequest {
  // Origin location (city/address from user form)
  originAddress: string;
  originCity: string;
  originCountry: string;

  // Destination location (city/address from user form)
  destinationAddress: string;
  destinationCity: string;
  destinationCountry: string;

  // Shipment details
  pickupDate: string;
  containerType: string;
  containerQuantity: number;
  weightKg: number;

  // Inland transport (pre-carriage = origin to port, on-carriage = port to destination)
  includePreCarriage: boolean;  // "Ön taşıma" - Ground transport from origin to port
  includeOnCarriage: boolean;    // Ground transport from port to destination
}

export interface CarrierQuote {
  carrier: string;
  logo: string;
  oceanFreight?: number;  // Optional - may not be available from schedule APIs
  preCarriage?: number;   // Optional
  onCarriage?: number;    // Optional
  total?: number;         // Optional
  currency?: string;      // Currency code (e.g., USD, EUR)
  transitTime: string;
  departureDate: string;
  arrivalDate: string;
  vessel: string;
  validUntil: string;

  // Additional schedule details
  gateInDeadline?: string;        // Container gate-in deadline
  documentCutoff?: string;        // Documentation cutoff
  vesselIMO?: string;             // IMO number
  voyageNumber?: string;          // Voyage/reference number
  serviceName?: string;           // Service name (e.g., SLR)

  metadata?: any;
}

export interface MaerskCredentials {
  consumerKey: string;
  consumerSecret: string;
}

export interface MSCCredentials {
  apiKey: string;
  username: string;
  password: string;
}

export interface CMACGMCredentials {
  clientId: string;
  clientSecret: string;
}

export interface HapagLloydCredentials {
  apiKey: string;        // OAuth Client ID
  apiSecret: string;     // OAuth Client Secret
  customerEmail?: string; // Email with valid Hapag Lloyd Online business access
}

export interface OOCLCredentials {
  apiKey: string;
  clientId: string;
}
