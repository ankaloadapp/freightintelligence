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
exports.MaerskClient = void 0;
const axios_1 = __importDefault(require("axios"));
const functions = __importStar(require("firebase-functions"));
const portMapping_1 = require("../../utils/portMapping");
/**
 * Maersk API Client
 * Uses Consumer-Key authentication
 * API Documentation: https://developer.maersk.com/
 * Using Ocean Commercial Schedules [DCSA] API
 */
class MaerskClient {
    constructor(credentials) {
        this.credentials = credentials;
        this.baseURL = 'https://api.maersk.com';
        this.schedulesURL = `${this.baseURL}/ocean/commercial-schedules/dcsa/v1/point-to-point-routes`;
        this.axiosInstance = axios_1.default.create({
            baseURL: this.baseURL,
            timeout: 30000,
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'Consumer-Key': this.credentials.consumerKey,
                'API-Version': '1',
                'Carrier-Extensions-Version': '1',
            },
        });
    }
    /**
     * Get quote from Maersk DCSA Commercial Schedules API
     */
    async getQuote(request) {
        var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l;
        try {
            // Convert city names to port codes
            const originPort = (0, portMapping_1.getPortLocation)(request.originCity, request.originCountry, request.originAddress, true, // isOrigin
            request.includePreCarriage);
            const destPort = (0, portMapping_1.getPortLocation)(request.destinationCity, request.destinationCountry, request.destinationAddress, false, // isOrigin
            request.includeOnCarriage);
            if (!originPort || !destPort) {
                const missingPort = !originPort ? `${request.originCity}, ${request.originCountry}` : `${request.destinationCity}, ${request.destinationCountry}`;
                throw new Error(`Could not find port for: ${missingPort}. Please use a major port city or contact support.`);
            }
            functions.logger.info('Maersk port mapping', {
                origin: (0, portMapping_1.formatPortLocation)(originPort),
                destination: (0, portMapping_1.formatPortLocation)(destPort),
            });
            // Extract UN Location Codes (5 characters)
            const placeOfReceipt = originPort.unlocode.toUpperCase();
            const placeOfDelivery = destPort.unlocode.toUpperCase();
            // Map container type to ISO equipment code
            const isoEquipmentCode = this.mapContainerTypeToISO(request.containerType);
            const cargoType = request.containerType.includes('reefer') ? 'REEF' : 'DRY';
            // Prepare query parameters for DCSA API
            const params = {
                placeOfReceipt,
                placeOfDelivery,
                departureStartDate: request.pickupDate,
                cargoType,
                ISOEquipmentCode: isoEquipmentCode,
            };
            // Add optional parameters
            if (request.includePreCarriage || request.includeOnCarriage) {
                params.receiptTypeAtOrigin = request.includePreCarriage ? 'SD' : 'CY';
                params.deliveryTypeAtDestination = request.includeOnCarriage ? 'SD' : 'CY';
            }
            // Calculate end date (4 weeks from start date)
            const startDate = new Date(request.pickupDate);
            const endDate = new Date(startDate);
            endDate.setDate(endDate.getDate() + 28);
            params.departureEndDate = endDate.toISOString().split('T')[0];
            functions.logger.info('Requesting DCSA schedules from Maersk', {
                params,
                originPort: { code: placeOfReceipt, city: originPort.city },
                destPort: { code: placeOfDelivery, city: destPort.city },
                hasConsumerKey: !!this.credentials.consumerKey,
                consumerKeyLength: ((_a = this.credentials.consumerKey) === null || _a === void 0 ? void 0 : _a.length) || 0
            });
            const response = await this.axiosInstance.get(this.schedulesURL, { params });
            functions.logger.info('Maersk API response', {
                status: response.status,
                hasData: !!response.data,
                routeCount: Array.isArray(response.data) ? response.data.length : 0,
            });
            // Transform Maersk response to our format
            return this.transformResponse(response.data, request);
        }
        catch (error) {
            functions.logger.error('Error getting Maersk quote:', {
                status: (_b = error.response) === null || _b === void 0 ? void 0 : _b.status,
                statusText: (_c = error.response) === null || _c === void 0 ? void 0 : _c.statusText,
                message: ((_e = (_d = error.response) === null || _d === void 0 ? void 0 : _d.data) === null || _e === void 0 ? void 0 : _e.message) || error.message,
                data: (_f = error.response) === null || _f === void 0 ? void 0 : _f.data,
                headers: (_g = error.response) === null || _g === void 0 ? void 0 : _g.headers,
                requestUrl: (_h = error.config) === null || _h === void 0 ? void 0 : _h.url,
                requestHeaders: (_j = error.config) === null || _j === void 0 ? void 0 : _j.headers,
            });
            // Extract error message from Maersk API response
            let errorMessage = error.message;
            if (((_l = (_k = error.response) === null || _k === void 0 ? void 0 : _k.data) === null || _l === void 0 ? void 0 : _l.error) && Array.isArray(error.response.data.error)) {
                const maerskError = error.response.data.error[0];
                errorMessage = (maerskError === null || maerskError === void 0 ? void 0 : maerskError.message) || errorMessage;
            }
            throw new Error(`Maersk API error: ${errorMessage}`);
        }
    }
    /**
     * Map standard container types to ISO equipment codes (ISO 6346)
     * Format: 2 digits (size/height) + 1 letter (type) + 1 digit (specific characteristics)
     * Reference: ISO 6346 standard and BIC code registry
     */
    mapContainerTypeToISO(type) {
        const typeMap = {
            '20ft': '22G1', // 20ft GP with passive vents (standard)
            '40ft': '42G1', // 40ft GP with passive vents (standard)
            '40ft-hc': '45G1', // 40ft High Cube GP with passive vents
            '20ft-reefer': '22R0', // 20ft Refrigerated ONLY (most common)
            '40ft-reefer': '42R0', // 40ft Refrigerated ONLY (most common)
            'open-top': '42U0', // 40ft Open Top basic
            'flat-rack': '42P0', // 40ft Platform/Flat Rack basic
        };
        return typeMap[type] || '42G1'; // Default to 40ft GP (Maersk default)
    }
    /**
     * Transform Maersk DCSA API response to our standard format
     */
    transformResponse(data, originalRequest) {
        var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k;
        functions.logger.info('Maersk DCSA API response received', {
            hasData: !!data,
            routeCount: Array.isArray(data) ? data.length : 0
        });
        // DCSA API returns an array of routes
        const routes = Array.isArray(data) ? data : [];
        if (routes.length === 0) {
            throw new Error('No routes available for this route');
        }
        // Take the first route (routes are typically sorted by departure date)
        const route = routes[0];
        // Extract transport legs (DCSA uses 'legs' not 'transportLegs')
        const legs = route.legs || [];
        // Get vessel information from the first ocean leg
        const oceanLeg = legs.find((leg) => { var _a; return ((_a = leg.transport) === null || _a === void 0 ? void 0 : _a.modeOfTransport) === 'VESSEL'; });
        // Extract vessel details from the proper location in DCSA structure
        const vessel = (_a = oceanLeg === null || oceanLeg === void 0 ? void 0 : oceanLeg.transport) === null || _a === void 0 ? void 0 : _a.vessel;
        const vesselName = (vessel === null || vessel === void 0 ? void 0 : vessel.name) || 'Maersk Vessel';
        const vesselIMO = (vessel === null || vessel === void 0 ? void 0 : vessel.vesselIMONumber) || null;
        // Extract service information from servicePartners
        const servicePartner = (_c = (_b = oceanLeg === null || oceanLeg === void 0 ? void 0 : oceanLeg.transport) === null || _b === void 0 ? void 0 : _b.servicePartners) === null || _c === void 0 ? void 0 : _c[0];
        const serviceName = (servicePartner === null || servicePartner === void 0 ? void 0 : servicePartner.carrierServiceName) || null;
        const voyageNumber = (servicePartner === null || servicePartner === void 0 ? void 0 : servicePartner.carrierExportVoyageNumber) || (servicePartner === null || servicePartner === void 0 ? void 0 : servicePartner.carrierImportVoyageNumber) || null;
        // Extract departure and arrival information from legs
        const firstLeg = legs[0];
        const lastLeg = legs[legs.length - 1];
        const departureDate = ((_e = (_d = firstLeg === null || firstLeg === void 0 ? void 0 : firstLeg.departure) === null || _d === void 0 ? void 0 : _d.dateTime) === null || _e === void 0 ? void 0 : _e.split('T')[0]) ||
            this.addDays(originalRequest.pickupDate, 3);
        const arrivalDate = ((_g = (_f = lastLeg === null || lastLeg === void 0 ? void 0 : lastLeg.arrival) === null || _f === void 0 ? void 0 : _f.dateTime) === null || _g === void 0 ? void 0 : _g.split('T')[0]) ||
            this.addDays(departureDate, route.transitTime || 20);
        // Use transit time from API or calculate it
        const transitDays = route.transitTime ||
            this.calculateTransitDays(departureDate, arrivalDate);
        // Format cut-off times if available (DCSA structure)
        const cutOffInfo = ((_h = route.cutOffTimes) === null || _h === void 0 ? void 0 : _h.map((cutOff) => ({
            type: cutOff.cutOffDateTimeCode,
            dateTime: cutOff.cutOffDateTime,
        }))) || [];
        // Extract gate-in deadline (Container Gate-in Deadline at the Load Port)
        // Common codes: DCO (Documentation), VGM (Verified Gross Mass), FCO (Full Container Load)
        const gateInCutoff = cutOffInfo.find((cutOff) => { var _a; return cutOff.type === 'FCO' || cutOff.type === 'VGM' || ((_a = cutOff.type) === null || _a === void 0 ? void 0 : _a.includes('Gate')); });
        const gateInDeadline = (gateInCutoff === null || gateInCutoff === void 0 ? void 0 : gateInCutoff.dateTime) || null;
        // Extract document cutoff
        const docCutoff = cutOffInfo.find((cutOff) => { var _a; return cutOff.type === 'DCO' || ((_a = cutOff.type) === null || _a === void 0 ? void 0 : _a.includes('Document')); });
        const documentCutoff = (docCutoff === null || docCutoff === void 0 ? void 0 : docCutoff.dateTime) || null;
        // Log extracted information for debugging
        functions.logger.info('Extracted Maersk schedule details', {
            vesselName,
            vesselIMO,
            gateInDeadline,
            documentCutoff,
            serviceName,
            voyageNumber: oceanLeg === null || oceanLeg === void 0 ? void 0 : oceanLeg.voyageNumber,
            cutOffCount: cutOffInfo.length,
            cutOffTypes: cutOffInfo.map((c) => c.type),
        });
        // Note: DCSA API doesn't include pricing
        // Pricing must be obtained from a separate Rates API or manual configuration
        // We don't include pricing fields when they're not available
        // Filter out undefined values from metadata (Firestore doesn't accept undefined)
        const metadata = {
            routingReference: route.routingReference || null,
            solutionNumber: route.solutionNumber || null,
            placeOfReceipt: ((_j = route.placeOfReceipt) === null || _j === void 0 ? void 0 : _j.UNLocationCode) || null,
            placeOfDelivery: ((_k = route.placeOfDelivery) === null || _k === void 0 ? void 0 : _k.UNLocationCode) || null,
            receiptType: route.receiptTypeAtOrigin || null,
            deliveryType: route.deliveryTypeAtDestination || null,
            vesselIMONumber: vesselIMO || null,
            transportLegs: legs.map((leg) => {
                var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m;
                return ({
                    mode: ((_a = leg.transport) === null || _a === void 0 ? void 0 : _a.modeOfTransport) || null,
                    departure: {
                        location: ((_c = (_b = leg.departure) === null || _b === void 0 ? void 0 : _b.location) === null || _c === void 0 ? void 0 : _c.UNLocationCode) || null,
                        date: ((_d = leg.departure) === null || _d === void 0 ? void 0 : _d.dateTime) || null,
                    },
                    arrival: {
                        location: ((_f = (_e = leg.arrival) === null || _e === void 0 ? void 0 : _e.location) === null || _f === void 0 ? void 0 : _f.UNLocationCode) || null,
                        date: ((_g = leg.arrival) === null || _g === void 0 ? void 0 : _g.dateTime) || null,
                    },
                    vesselName: ((_j = (_h = leg.transport) === null || _h === void 0 ? void 0 : _h.vessel) === null || _j === void 0 ? void 0 : _j.name) || null,
                    voyageNumber: ((_m = (_l = (_k = leg.transport) === null || _k === void 0 ? void 0 : _k.servicePartners) === null || _l === void 0 ? void 0 : _l[0]) === null || _m === void 0 ? void 0 : _m.carrierExportVoyageNumber) || null,
                });
            }),
            cutOffTimes: cutOffInfo,
        };
        return {
            carrier: 'Maersk',
            logo: 'https://www.maersk.com/~/media/maersk/images/logos/maersk-logo.svg',
            // Omit pricing - not available from DCSA Schedules API
            transitTime: `${transitDays} days`,
            departureDate,
            arrivalDate,
            vessel: vesselName,
            validUntil: this.addDays(new Date().toISOString(), 7),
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
        return diffDays || 20; // Default to 20 days if calculation fails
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
exports.MaerskClient = MaerskClient;
//# sourceMappingURL=maerskClient.js.map