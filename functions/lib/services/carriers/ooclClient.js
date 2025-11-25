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
exports.OOCLClient = void 0;
const axios_1 = __importDefault(require("axios"));
const functions = __importStar(require("firebase-functions"));
const countryMapper_1 = require("../../utils/countryMapper");
/**
 * OOCL (Orient Overseas Container Line) API Client
 * Uses API Key + Client ID (Customer Code) for authentication
 * API Documentation: Contact ecom@oocl.com
 */
class OOCLClient {
    constructor(credentials) {
        this.credentials = credentials;
        this.baseURL = 'https://api.oocl.com';
        this.ratesURL = `${this.baseURL}/rates/instant`;
        this.axiosInstance = axios_1.default.create({
            baseURL: this.baseURL,
            timeout: 30000,
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'X-Api-Key': credentials.apiKey,
                'X-Customer-Code': credentials.clientId,
            },
        });
    }
    /**
     * Get quote from OOCL
     */
    async getQuote(request) {
        var _a, _b, _c, _d, _e, _f;
        try {
            // Transform request to OOCL format
            const ooclRequest = {
                placeOfReceipt: {
                    city: request.originCity,
                    country: (0, countryMapper_1.getCountryCode)(request.originCountry),
                },
                placeOfDelivery: {
                    city: request.destinationCity,
                    country: (0, countryMapper_1.getCountryCode)(request.destinationCountry),
                },
                cargoReadyDate: request.pickupDate,
                containers: [{
                        type: this.mapContainerType(request.containerType),
                        quantity: request.containerQuantity,
                        weight: {
                            value: request.weightKg,
                            unit: 'KG',
                        },
                    }],
                includeOriginHaulage: request.includePreCarriage,
                includeDestinationHaulage: request.includeOnCarriage,
            };
            functions.logger.info('Requesting quote from OOCL', { request: ooclRequest });
            const response = await this.axiosInstance.post(this.ratesURL, ooclRequest);
            // Transform OOCL response to our format
            return this.transformResponse(response.data, request);
        }
        catch (error) {
            functions.logger.error('Error getting OOCL quote:', {
                status: (_a = error.response) === null || _a === void 0 ? void 0 : _a.status,
                message: ((_c = (_b = error.response) === null || _b === void 0 ? void 0 : _b.data) === null || _c === void 0 ? void 0 : _c.message) || error.message,
                data: (_d = error.response) === null || _d === void 0 ? void 0 : _d.data,
            });
            throw new Error(`OOCL API error: ${((_f = (_e = error.response) === null || _e === void 0 ? void 0 : _e.data) === null || _f === void 0 ? void 0 : _f.message) || error.message}`);
        }
    }
    /**
     * Map standard container types to OOCL container codes
     */
    mapContainerType(type) {
        const typeMap = {
            '20ft': '20GP',
            '40ft': '40GP',
            '40ft-hc': '40HC',
            '20ft-reefer': '20RF',
            '40ft-reefer': '40RH',
            'open-top': '40OT',
            'flat-rack': '40FR',
        };
        return typeMap[type] || '40GP';
    }
    /**
     * Transform OOCL API response to our standard format
     */
    transformResponse(data, originalRequest) {
        var _a, _b, _c, _d, _e;
        const rate = ((_a = data.rates) === null || _a === void 0 ? void 0 : _a[0]) || data;
        // Extract pricing
        const oceanFreight = ((_b = rate.oceanFreightCharges) === null || _b === void 0 ? void 0 : _b.amount) || 0;
        const preCarriage = ((_c = rate.originHaulageCharges) === null || _c === void 0 ? void 0 : _c.amount) || 0;
        const onCarriage = ((_d = rate.destinationHaulageCharges) === null || _d === void 0 ? void 0 : _d.amount) || 0;
        const total = ((_e = rate.totalCharges) === null || _e === void 0 ? void 0 : _e.amount) || (oceanFreight + preCarriage + onCarriage);
        // Extract dates
        const departureDate = rate.estimatedDepartureDate || this.addDays(originalRequest.pickupDate, 3);
        const arrivalDate = rate.estimatedArrivalDate || this.addDays(departureDate, rate.transitDays || 24);
        // Calculate transit time
        const transitDays = rate.transitDays || 24;
        return {
            carrier: 'OOCL',
            logo: 'https://www.oocl.com/styles/oocl/logo.svg',
            oceanFreight,
            preCarriage,
            onCarriage,
            total,
            transitTime: `${transitDays}-${transitDays + 4} days`,
            departureDate,
            arrivalDate,
            vessel: rate.vesselName || 'OOCL Vessel',
            validUntil: rate.quoteValidUntil || this.addDays(new Date().toISOString(), 7),
            metadata: {
                rateReference: rate.reference,
                serviceLoop: rate.serviceLoop,
                voyageNumber: rate.voyageNumber,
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
exports.OOCLClient = OOCLClient;
//# sourceMappingURL=ooclClient.js.map