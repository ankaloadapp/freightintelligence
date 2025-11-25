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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CMACGMClient = void 0;
const axios_1 = __importDefault(require("axios"));
const functions = __importStar(require("firebase-functions"));
const countryMapper_1 = require("../../utils/countryMapper");
/**
 * CMA CGM API Client
 * Uses OAuth 2.0 client credentials flow
 * API Documentation: Contact digital.services@cma-cgm.com
 */
class CMACGMClient {
    constructor(credentials) {
        this.credentials = credentials;
        this.baseURL = 'https://api.cma-cgm.com';
        this.tokenURL = `${this.baseURL}/oauth/token`;
        this.ratesURL = `${this.baseURL}/ebusiness/api/rates`;
        this.accessToken = null;
        this.tokenExpiry = 0;
        this.axiosInstance = axios_1.default.create({
            baseURL: this.baseURL,
            timeout: 30000,
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
        });
    }
    /**
     * Get OAuth 2.0 access token
     */
    async getAccessToken() {
        var _a, _b, _c, _d, _e;
        // Check if we have a valid token
        if (this.accessToken && Date.now() < this.tokenExpiry) {
            return this.accessToken;
        }
        try {
            functions.logger.info('Requesting CMA CGM OAuth token');
            const response = await this.axiosInstance.post(this.tokenURL, new URLSearchParams({
                grant_type: 'client_credentials',
                client_id: this.credentials.clientId,
                client_secret: this.credentials.clientSecret,
            }), {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
            });
            this.accessToken = response.data.access_token;
            // Set expiry to 5 minutes before actual expiry for safety
            const expiresIn = response.data.expires_in || 3600;
            this.tokenExpiry = Date.now() + (expiresIn - 300) * 1000;
            functions.logger.info('CMA CGM OAuth token obtained successfully');
            return this.accessToken;
        }
        catch (error) {
            functions.logger.error('Error obtaining CMA CGM OAuth token:', {
                status: (_a = error.response) === null || _a === void 0 ? void 0 : _a.status,
                message: ((_c = (_b = error.response) === null || _b === void 0 ? void 0 : _b.data) === null || _c === void 0 ? void 0 : _c.error_description) || error.message,
            });
            throw new Error(`CMA CGM authentication failed: ${((_e = (_d = error.response) === null || _d === void 0 ? void 0 : _d.data) === null || _e === void 0 ? void 0 : _e.error_description) || error.message}`);
        }
    }
    /**
     * Get quote from CMA CGM
     */
    async getQuote(request) {
        var _a, _b, _c, _d, _e, _f;
        try {
            const token = await this.getAccessToken();
            // Transform request to CMA CGM format
            const cmaCgmRequest = {
                originLocation: {
                    cityName: request.originCity,
                    countryCode: (0, countryMapper_1.getCountryCode)(request.originCountry),
                },
                destinationLocation: {
                    cityName: request.destinationCity,
                    countryCode: (0, countryMapper_1.getCountryCode)(request.destinationCountry),
                },
                cargoReadyDate: request.pickupDate,
                containerDetails: [{
                        containerType: this.mapContainerType(request.containerType),
                        quantity: request.containerQuantity,
                        weight: request.weightKg,
                        weightUnit: 'KG',
                    }],
                includeOriginInland: request.includePreCarriage,
                includeDestinationInland: request.includeOnCarriage,
            };
            functions.logger.info('Requesting quote from CMA CGM', { request: cmaCgmRequest });
            const response = await this.axiosInstance.post(this.ratesURL, cmaCgmRequest, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });
            // Transform CMA CGM response to our format
            return this.transformResponse(response.data, request);
        }
        catch (error) {
            functions.logger.error('Error getting CMA CGM quote:', {
                status: (_a = error.response) === null || _a === void 0 ? void 0 : _a.status,
                message: ((_c = (_b = error.response) === null || _b === void 0 ? void 0 : _b.data) === null || _c === void 0 ? void 0 : _c.message) || error.message,
                data: (_d = error.response) === null || _d === void 0 ? void 0 : _d.data,
            });
            throw new Error(`CMA CGM API error: ${((_f = (_e = error.response) === null || _e === void 0 ? void 0 : _e.data) === null || _f === void 0 ? void 0 : _f.message) || error.message}`);
        }
    }
    /**
     * Map standard container types to CMA CGM container codes
     */
    mapContainerType(type) {
        const typeMap = {
            '20ft': '20DV',
            '40ft': '40DV',
            '40ft-hc': '40HC',
            '20ft-reefer': '20RF',
            '40ft-reefer': '40RH',
            'open-top': '40OT',
            'flat-rack': '40FR',
        };
        return typeMap[type] || '40DV';
    }
    /**
     * Transform CMA CGM API response to our standard format
     */
    transformResponse(data, originalRequest) {
        var _a, _b, _c, _d, _e;
        const quotation = ((_a = data.quotations) === null || _a === void 0 ? void 0 : _a[0]) || data;
        // Extract pricing
        const oceanFreight = ((_b = quotation.oceanFreightCharges) === null || _b === void 0 ? void 0 : _b.amount) || 0;
        const preCarriage = ((_c = quotation.originInlandCharges) === null || _c === void 0 ? void 0 : _c.amount) || 0;
        const onCarriage = ((_d = quotation.destinationInlandCharges) === null || _d === void 0 ? void 0 : _d.amount) || 0;
        const total = ((_e = quotation.totalCharges) === null || _e === void 0 ? void 0 : _e.amount) || (oceanFreight + preCarriage + onCarriage);
        // Extract dates
        const departureDate = quotation.estimatedDepartureDate || this.addDays(originalRequest.pickupDate, 3);
        const arrivalDate = quotation.estimatedArrivalDate || this.addDays(departureDate, quotation.transitTime || 25);
        // Calculate transit time
        const transitDays = quotation.transitTime || 25;
        return {
            carrier: 'CMA CGM',
            logo: 'https://www.cma-cgm.com/static/logos/cma-cgm-logo.svg',
            oceanFreight,
            preCarriage,
            onCarriage,
            total,
            transitTime: `${transitDays}-${transitDays + 4} days`,
            departureDate,
            arrivalDate,
            vessel: quotation.vesselName || 'CMA CGM Vessel',
            validUntil: quotation.validityDate || this.addDays(new Date().toISOString(), 7),
            metadata: {
                quotationReference: quotation.reference,
                serviceCode: quotation.serviceCode,
                voyageReference: quotation.voyageReference,
            },
        };
    }
    /**
     * Helper to add days to a date string
     */
    addDays(dateString, days) {
        const date = new Date(dateString);
        date.setDate(date.getDate() + days);
        return date.toISOString().split('T')[0];
    }
}
exports.CMACGMClient = CMACGMClient;
//# sourceMappingURL=cmaCgmClient.js.map