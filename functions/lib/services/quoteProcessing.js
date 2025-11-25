"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.QuoteProcessingService = void 0;
const functions = __importStar(require("firebase-functions"));
const maerskClient_1 = require("./carriers/maerskClient");
const mscClient_1 = require("./carriers/mscClient");
const cmaCgmClient_1 = require("./carriers/cmaCgmClient");
const hapagLloydClient_1 = require("./carriers/hapagLloydClient");
const ooclClient_1 = require("./carriers/ooclClient");
class QuoteProcessingService {
    constructor(db) {
        this.db = db;
    }
    /**
     * Get quotes from all carriers with valid credentials
     */
    async getQuotesFromCarriers(quoteRequest, carrierCredentials) {
        const quotes = [];
        const carriers = ['maersk', 'msc', 'cmaCgm', 'hapagLloyd', 'oocl'];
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
            }
            catch (error) {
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
            }
            else if (result.status === 'rejected') {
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
    async getQuoteFromCarrier(carrier, request, credentials) {
        functions.logger.info(`Fetching quote from ${carrier}`);
        switch (carrier) {
            case 'maersk': {
                const client = new maerskClient_1.MaerskClient(credentials);
                return await client.getQuote(request);
            }
            case 'msc': {
                const client = new mscClient_1.MSCClient(credentials);
                return await client.getQuote(request);
            }
            case 'cmaCgm': {
                const client = new cmaCgmClient_1.CMACGMClient(credentials);
                return await client.getQuote(request);
            }
            case 'hapagLloyd': {
                const client = new hapagLloydClient_1.HapagLloydClient(credentials);
                return await client.getQuote(request);
            }
            case 'oocl': {
                const client = new ooclClient_1.OOCLClient(credentials);
                return await client.getQuote(request);
            }
            default:
                throw new Error(`Unknown carrier: ${carrier}`);
        }
    }
    /**
     * Validate that a carrier has all required credentials
     */
    hasValidCredentials(carrier, credentials) {
        if (!credentials)
            return false;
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
    isValidString(value) {
        return !!value && value.trim().length >= 10;
    }
}
exports.QuoteProcessingService = QuoteProcessingService;
//# sourceMappingURL=quoteProcessing.js.map