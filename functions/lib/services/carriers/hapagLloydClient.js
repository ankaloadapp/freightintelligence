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
exports.HapagLloydClient = void 0;
const axios_1 = __importDefault(require("axios"));
const functions = __importStar(require("firebase-functions"));
const portMapping_1 = require("../../utils/portMapping");
/**
 * Hapag-Lloyd API Client
 * Uses IBM API Connect authentication (X-IBM-Client-Id and X-IBM-Client-Secret headers)
 * API Documentation: https://developer.hapag-lloyd.com/
 * Using Prices API v2 (Quotation Booking Engine)
 *
 * NOTE: Despite the documentation mentioning OAuth, the actual API uses API Key authentication
 * via X-IBM-Client-Id and X-IBM-Client-Secret headers (IBM API Connect pattern)
 */
class HapagLloydClient {
    constructor(credentials) {
        this.credentials = credentials;
        this.baseURL = 'https://api.hlag.com';
        this.pricesURL = `${this.baseURL}/hlag/external/v2/quotation-booking-engine/external/prices`;
        // IBM API Connect uses Client ID and Client Secret as headers
        this.axiosInstance = axios_1.default.create({
            baseURL: this.baseURL,
            timeout: 30000,
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'X-IBM-Client-Id': this.credentials.apiKey,
                'X-IBM-Client-Secret': this.credentials.apiSecret,
            },
        });
        functions.logger.info('Hapag-Lloyd client initialized with IBM API Connect headers');
    }
    /**
     * Get quote from Hapag-Lloyd Prices API
     * According to API spec, must include required fields and follow OfferRequest schema
     */
    async getQuote(request) {
        var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p;
        try {
            // Convert city names to port codes using port mapping
            const originPort = (0, portMapping_1.getPortLocation)(request.originCity, request.originCountry, request.originAddress, true, // isOrigin
            request.includePreCarriage);
            const destPort = (0, portMapping_1.getPortLocation)(request.destinationCity, request.destinationCountry, request.destinationAddress, false, // isOrigin
            request.includeOnCarriage);
            if (!originPort || !destPort) {
                const missingPort = !originPort ? `${request.originCity}, ${request.originCountry}` : `${request.destinationCity}, ${request.destinationCountry}`;
                throw new Error(`Could not find port for: ${missingPort}. Please use a major port city or contact support.`);
            }
            functions.logger.info('Hapag-Lloyd port mapping', {
                origin: (0, portMapping_1.formatPortLocation)(originPort),
                destination: (0, portMapping_1.formatPortLocation)(destPort),
            });
            // Map container type to Hapag-Lloyd ISO equipment codes
            const requestedEquipmentSizeType = this.mapContainerTypeToISO(request.containerType);
            // Calculate earliest departure date (must be at least 4 calendar days in future)
            const minDepartureDate = new Date();
            minDepartureDate.setDate(minDepartureDate.getDate() + 4);
            const requestedDate = new Date(request.pickupDate);
            const earliestDepartureDate = requestedDate > minDepartureDate
                ? request.pickupDate
                : minDepartureDate.toISOString().split('T')[0];
            // Build OfferRequest payload according to OpenAPI spec
            // Required fields: placeOfReceipt, placeOfDelivery, requestedEquipment, commodity,
            // receiptTypeAtOrigin, deliveryTypeAtDestination, earliestDepartureDate,
            // productIdentifiers, customerIdentifier
            const hapagLloydRequest = {
                placeOfReceipt: {
                    locode: originPort.unlocode.toUpperCase(),
                },
                placeOfDelivery: {
                    locode: destPort.unlocode.toUpperCase(),
                },
                requestedEquipment: {
                    requestedEquipmentSizeType: requestedEquipmentSizeType,
                    requestedEquipmentUnits: request.containerQuantity || 1,
                    isNonOperatingReefer: false,
                    shippersOwnedContainer: false,
                },
                commodity: {
                    commodityTypeGroup: 'FAK', // FAK (Freight All Kinds) is always valid
                    cargoGrossWeight: request.weightKg || 20000,
                    cargoGrossWeightUnit: 'KG',
                    isHazardous: false,
                },
                receiptTypeAtOrigin: request.includePreCarriage ? 'SD' : 'CY',
                deliveryTypeAtDestination: request.includeOnCarriage ? 'SD' : 'CY',
                earliestDepartureDate,
                productIdentifiers: ['QUICK_QUOTES', 'QUICK_QUOTES_SPOT'],
                customerIdentifier: this.credentials.customerEmail || 'customer@example.com',
            };
            functions.logger.info('Requesting quote from Hapag-Lloyd Prices API', {
                request: hapagLloydRequest,
                originPort: { code: originPort.unlocode, city: originPort.city },
                destPort: { code: destPort.unlocode, city: destPort.city },
                hasClientId: !!this.credentials.apiKey,
                hasClientSecret: !!this.credentials.apiSecret,
            });
            // Make API call with IBM API Connect headers (already set in axiosInstance)
            const response = await this.axiosInstance.post(this.pricesURL, hapagLloydRequest);
            functions.logger.info('Hapag-Lloyd API response', {
                status: response.status,
                hasData: !!response.data,
                offerCount: ((_b = (_a = response.data) === null || _a === void 0 ? void 0 : _a.offers) === null || _b === void 0 ? void 0 : _b.length) || 0,
            });
            // Transform Hapag-Lloyd response to our format
            return this.transformResponse(response.data, request);
        }
        catch (error) {
            functions.logger.error('Error getting Hapag-Lloyd quote:', {
                status: (_c = error.response) === null || _c === void 0 ? void 0 : _c.status,
                statusText: (_d = error.response) === null || _d === void 0 ? void 0 : _d.statusText,
                message: ((_f = (_e = error.response) === null || _e === void 0 ? void 0 : _e.data) === null || _f === void 0 ? void 0 : _f.message) || error.message,
                data: (_g = error.response) === null || _g === void 0 ? void 0 : _g.data,
                headers: (_h = error.response) === null || _h === void 0 ? void 0 : _h.headers,
                requestUrl: (_j = error.config) === null || _j === void 0 ? void 0 : _j.url,
                requestHeaders: (_k = error.config) === null || _k === void 0 ? void 0 : _k.headers,
            });
            // Extract error message from Hapag-Lloyd API response
            let errorMessage = error.message;
            if ((_m = (_l = error.response) === null || _l === void 0 ? void 0 : _l.data) === null || _m === void 0 ? void 0 : _m.detail) {
                errorMessage = error.response.data.detail;
            }
            else if ((_p = (_o = error.response) === null || _o === void 0 ? void 0 : _o.data) === null || _p === void 0 ? void 0 : _p.title) {
                errorMessage = error.response.data.title;
            }
            throw new Error(`Hapag-Lloyd API error: ${errorMessage}`);
        }
    }
    /**
     * Map standard container types to Hapag-Lloyd ISO Container Type Groups
     * According to API documentation, Hapag-Lloyd uses specific codes:
     * - 22GP (20' General Purpose)
     * - 42GP (40' General Purpose)
     * - 45GP (40' General Purpose High Cube)
     * - 22RT (20' Operating Reefer)
     * - 45RT (40' Operating Reefer / Non Operating Reefer)
     * - 22PC (20' Flatrack in-gauge)
     * - 42PC (40' Flatrack in-gauge)
     * - 45PC (40' High Cube Flatrack in-gauge)
     * - 22UT (20' Open Top in-gauge)
     * - 42UT (40' Open Top in-gauge)
     * - 45UT (40' High Cube Open Top in-gauge)
     * - 45UP (40' High Cube Hard Top in-gauge)
     * etc.
     */
    mapContainerTypeToISO(type) {
        const typeMap = {
            '20ft': '22GP', // 20' General Purpose
            '40ft': '42GP', // 40' General Purpose
            '40ft-hc': '45GP', // 40' High Cube General Purpose
            '20ft-reefer': '22RT', // 20' Operating Reefer
            '40ft-reefer': '45RT', // 40' Operating Reefer
            'open-top': '42UT', // 40' Open Top in-gauge
            'flat-rack': '42PC', // 40' Flatrack in-gauge
        };
        return typeMap[type] || '42GP'; // Default to 40' General Purpose
    }
    /**
     * Transform Hapag-Lloyd OfferResponse to our standard format
     * According to OpenAPI spec (OfferResponse schema):
     * - offers[] array where each offer contains:
     *   - carrierOfferRequestReference (UUID)
     *   - productIdentifier (QUICK_QUOTES or QUICK_QUOTES_SPOT)
     *   - placeOfReceipt, placeOfDelivery (Locode strings)
     *   - portOfLoading, portOfDischarge (Locode strings)
     *   - transitTime (integer - days)
     *   - cutOffDateTime, documentationClosureDateTime, verifiedGrossMassDateTime
     *   - legs[] (Ocean or Intermodal)
     *   - equipments[] containing rates[] and valueAddedServices[]
     */
    transformResponse(data, originalRequest) {
        var _a, _b, _c, _d;
        functions.logger.info('Hapag-Lloyd API response received', {
            hasData: !!data,
            offerCount: ((_a = data === null || data === void 0 ? void 0 : data.offers) === null || _a === void 0 ? void 0 : _a.length) || 0,
        });
        // OfferResponse returns an array of offers
        const offers = (data === null || data === void 0 ? void 0 : data.offers) || [];
        if (offers.length === 0) {
            const errorReason = (data === null || data === void 0 ? void 0 : data.overarchingErrorReason) || 'Unknown error';
            throw new Error(`No offers available for this route. Reason: ${errorReason}`);
        }
        // Take the first offer (typically best/fastest)
        const offer = offers[0];
        // Extract legs (transport segments) - can be Ocean or Intermodal
        const legs = offer.legs || [];
        // Get vessel information from the first Ocean leg
        const oceanLeg = legs.find((leg) => leg.vesselName || leg.vesselImoNumber || leg.carrierServiceName);
        // Extract vessel details from Ocean leg according to API schema
        const vesselName = (oceanLeg === null || oceanLeg === void 0 ? void 0 : oceanLeg.vesselName) || 'Hapag-Lloyd Vessel';
        const vesselIMO = (oceanLeg === null || oceanLeg === void 0 ? void 0 : oceanLeg.vesselImoNumber) || null;
        const voyageNumber = (oceanLeg === null || oceanLeg === void 0 ? void 0 : oceanLeg.scheduleVoyageNumber) || null;
        const serviceName = (oceanLeg === null || oceanLeg === void 0 ? void 0 : oceanLeg.carrierServiceName) || null;
        // Extract dates - API returns ISO datetime strings
        const placeOfReceiptDate = ((_b = offer.placeOfReceiptDate) === null || _b === void 0 ? void 0 : _b.split('T')[0]) ||
            this.addDays(originalRequest.pickupDate, 3);
        const placeOfDeliveryDate = ((_c = offer.placeOfDeliveryDateTime) === null || _c === void 0 ? void 0 : _c.split('T')[0]) ||
            this.addDays(placeOfReceiptDate, offer.transitTime || 18);
        // Transit time is already in days (integer) per API spec
        const transitDays = offer.transitTime || this.calculateTransitDays(placeOfReceiptDate, placeOfDeliveryDate);
        // Extract pricing from equipments[].rates[]
        // Rates have chargeTypeCode and amount
        const equipment = (_d = offer.equipments) === null || _d === void 0 ? void 0 : _d[0];
        const rates = (equipment === null || equipment === void 0 ? void 0 : equipment.rates) || [];
        // Find ocean freight (SEA charge)
        const seaRate = rates.find((r) => r.seaFreightIndicator === true || r.chargeTypeCode === 'SEA');
        const oceanFreight = (seaRate === null || seaRate === void 0 ? void 0 : seaRate.amount) || null;
        // Find origin charges (PRE carriage)
        const preRates = rates.filter((r) => r.motDirectionIndicator === 'PRE');
        const preCarriage = preRates.length > 0
            ? preRates.reduce((sum, r) => sum + (r.amount || 0), 0)
            : null;
        // Find destination charges (POST carriage)
        const postRates = rates.filter((r) => r.motDirectionIndicator === 'POST');
        const onCarriage = postRates.length > 0
            ? postRates.reduce((sum, r) => sum + (r.amount || 0), 0)
            : null;
        // Calculate total
        let total = null;
        if (oceanFreight !== null) {
            total = rates.reduce((sum, r) => sum + (r.amount || 0), 0);
        }
        // Extract cut-off times - API provides dateTime strings
        const gateInDeadline = offer.cutOffDateTime || null;
        const documentCutoff = offer.documentationClosureDateTime || null;
        // Extract validity date
        const validUntil = offer.offerValidTo || this.addDays(new Date().toISOString(), 7);
        // Log extracted information for debugging
        functions.logger.info('Extracted Hapag-Lloyd offer details', {
            carrierOfferRequestReference: offer.carrierOfferRequestReference,
            productIdentifier: offer.productIdentifier,
            vesselName,
            vesselIMO,
            voyageNumber,
            serviceName,
            gateInDeadline,
            documentCutoff,
            transitDays,
            hasOceanFreight: oceanFreight !== null,
            hasTotal: total !== null,
            legCount: legs.length,
            rateCount: rates.length,
        });
        // Build metadata (all fields must be null, not undefined, for Firestore)
        const metadata = {
            carrierOfferRequestReference: offer.carrierOfferRequestReference || null,
            productIdentifier: offer.productIdentifier || null,
            placeOfReceipt: offer.placeOfReceipt || null,
            portOfLoading: offer.portOfLoading || null,
            portOfDischarge: offer.portOfDischarge || null,
            placeOfDelivery: offer.placeOfDelivery || null,
            vesselIMONumber: vesselIMO || null,
            transportLegs: legs.map((leg) => ({
                modeOfTransport: leg.modeOfTransport || null,
                vesselName: leg.vesselName || null,
                vesselImoNumber: leg.vesselImoNumber || null,
                carrierServiceName: leg.carrierServiceName || null,
                scheduleVoyageNumber: leg.scheduleVoyageNumber || null,
                departureLocation: leg.departureLocation || null,
                departureDateTime: leg.departureDateTime || null,
                arrivalLocation: leg.arrivalLocation || null,
                arrivalDateTime: leg.arrivalDateTime || null,
            })),
            rates: rates.map((r) => ({
                chargeTypeCode: r.chargeTypeCode || null,
                chargeTypeShortDescription: r.chargeTypeShortDescription || null,
                amount: r.amount || null,
                currency: r.currency || null,
                unitOfMeasure: r.unitOfMeasure || null,
            })),
            valueAddedServices: (equipment === null || equipment === void 0 ? void 0 : equipment.valueAddedServices) || [],
        };
        return {
            carrier: 'Hapag-Lloyd',
            logo: 'https://www.hapag-lloyd.com/content/dam/website/images/logos/hapag-lloyd-logo.svg',
            // Only include pricing if available
            oceanFreight: oceanFreight !== null ? oceanFreight : undefined,
            preCarriage: preCarriage !== null ? preCarriage : undefined,
            onCarriage: onCarriage !== null ? onCarriage : undefined,
            total: total !== null ? total : undefined,
            currency: (seaRate === null || seaRate === void 0 ? void 0 : seaRate.currency) || 'USD',
            transitTime: `${transitDays} days`,
            departureDate: placeOfReceiptDate,
            arrivalDate: placeOfDeliveryDate,
            vessel: vesselName,
            validUntil,
            // Additional schedule details (all must be null, not undefined)
            gateInDeadline: gateInDeadline || null,
            documentCutoff: documentCutoff || null,
            vesselIMO: vesselIMO || null,
            voyageNumber: voyageNumber || null,
            serviceName: serviceName || null,
            metadata,
        };
    }
    /**
     * Calculate transit time in days between two dates
     */
    calculateTransitDays(startDate, endDate) {
        const start = new Date(startDate);
        const end = new Date(endDate);
        const diffTime = Math.abs(end.getTime() - start.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays || 18; // Default to 18 days if calculation fails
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
exports.HapagLloydClient = HapagLloydClient;
//# sourceMappingURL=hapagLloydClient.js.map