import * as admin from 'firebase-admin';
import * as functions from 'firebase-functions';
import { MaerskClient } from './carriers/maerskClient';
import { MSCClient } from './carriers/mscClient';
import { CMACGMClient } from './carriers/cmaCgmClient';
import { HapagLloydClient } from './carriers/hapagLloydClient';
import { OOCLClient } from './carriers/ooclClient';
import {
  MaerskCredentials,
  MSCCredentials,
  CMACGMCredentials,
  HapagLloydCredentials,
  OOCLCredentials,
  QuoteRequest,
  CarrierQuote,
} from './carriers/types';

interface AllCarrierCredentials {
  maersk?: MaerskCredentials;
  msc?: MSCCredentials;
  cmaCgm?: CMACGMCredentials;
  hapagLloyd?: HapagLloydCredentials;
  oocl?: OOCLCredentials;
}

type CarrierName = keyof AllCarrierCredentials;

export class QuoteProcessingService {
  constructor(private db: admin.firestore.Firestore) {}

  /**
   * Get quotes from all carriers with valid credentials
   */
  async getQuotesFromCarriers(
    quoteRequest: QuoteRequest,
    carrierCredentials: AllCarrierCredentials
  ): Promise<CarrierQuote[]> {
    const quotes: CarrierQuote[] = [];
    const carriers: CarrierName[] = ['maersk', 'msc', 'cmaCgm', 'hapagLloyd', 'oocl'];

    functions.logger.info('Processing quote request for carriers', {
      carriers: carriers.filter(c => this.hasValidCredentials(c, carrierCredentials[c])),
    });

    // Create promises for all carriers with valid credentials
    const quotePromises = carriers.map(async (carrier) => {
      const creds = carrierCredentials[carrier];

      if (!this.hasValidCredentials(carrier, creds)) {
        functions.logger.info(`Skipping ${carrier}: Invalid or missing credentials`);
        return null;
      }

      try {
        return await this.getQuoteFromCarrier(carrier, quoteRequest, creds);
      } catch (error: any) {
        functions.logger.error(`Error getting quote from ${carrier}:`, {
          message: error.message,
          stack: error.stack,
        });
        return null;
      }
    });

    // Wait for all quote requests to complete
    const results = await Promise.allSettled(quotePromises);

    results.forEach((result, index) => {
      const carrier = carriers[index];

      if (result.status === 'fulfilled' && result.value) {
        quotes.push(result.value);
        functions.logger.info(`Successfully retrieved quote from ${carrier}`);
      } else if (result.status === 'rejected') {
        functions.logger.error(`Failed to get quote from ${carrier}:`, result.reason);
      }
    });

    // Sort quotes by total price (lowest first)
    quotes.sort((a, b) => a.total - b.total);

    functions.logger.info(`Retrieved ${quotes.length} quotes from ${quotes.map(q => q.carrier).join(', ')}`);

    return quotes;
  }

  /**
   * Get quote from a specific carrier using their API client
   */
  private async getQuoteFromCarrier(
    carrier: CarrierName,
    request: QuoteRequest,
    credentials: any
  ): Promise<CarrierQuote> {
    functions.logger.info(`Fetching quote from ${carrier}`);

    switch (carrier) {
      case 'maersk': {
        const client = new MaerskClient(credentials as MaerskCredentials);
        return await client.getQuote(request);
      }

      case 'msc': {
        const client = new MSCClient(credentials as MSCCredentials);
        return await client.getQuote(request);
      }

      case 'cmaCgm': {
        const client = new CMACGMClient(credentials as CMACGMCredentials);
        return await client.getQuote(request);
      }

      case 'hapagLloyd': {
        const client = new HapagLloydClient(credentials as HapagLloydCredentials);
        return await client.getQuote(request);
      }

      case 'oocl': {
        const client = new OOCLClient(credentials as OOCLCredentials);
        return await client.getQuote(request);
      }

      default:
        throw new Error(`Unknown carrier: ${carrier}`);
    }
  }

  /**
   * Validate that a carrier has all required credentials
   */
  private hasValidCredentials(carrier: CarrierName, credentials: any): boolean {
    if (!credentials) return false;

    switch (carrier) {
      case 'maersk':
        return this.isValidString(credentials.consumerKey) &&
               this.isValidString(credentials.consumerSecret);

      case 'msc':
        return this.isValidString(credentials.apiKey) &&
               this.isValidString(credentials.username) &&
               this.isValidString(credentials.password);

      case 'cmaCgm':
        return this.isValidString(credentials.clientId) &&
               this.isValidString(credentials.clientSecret);

      case 'hapagLloyd':
        return this.isValidString(credentials.apiKey) &&
               this.isValidString(credentials.apiSecret);

      case 'oocl':
        return this.isValidString(credentials.apiKey) &&
               this.isValidString(credentials.clientId);

      default:
        return false;
    }
  }

  /**
   * Check if a string value is valid (not null/undefined/empty and at least 10 chars)
   */
  private isValidString(value: string | null | undefined): boolean {
    return !!value && value.trim().length >= 10;
  }
}
