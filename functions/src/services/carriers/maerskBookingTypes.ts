/**
 * TypeScript types for Maersk Ocean Booking v2 (DCSA)
 * Based on the official OpenAPI specification
 */

// ==================== Common Types ====================

export type ServiceType = 'CY' | 'SD' | 'CFS';
export type CargoMovementType = 'FCL' | 'LCL';
export type BookingStatus =
  | 'RECEIVED'
  | 'PENDING_UPDATE'
  | 'UPDATE_RECEIVED'
  | 'CONFIRMED'
  | 'PENDING_AMENDMENT'
  | 'REJECTED'
  | 'DECLINED'
  | 'CANCELLED'
  | 'COMPLETED';

export type LocationTypeCode = 'PRE' | 'POL' | 'POD' | 'PDE' | 'PCF' | 'OIR';
export type PartyFunction = 'DDR' | 'DDS' | 'COW' | 'COX' | 'N1' | 'N2' | 'NI' | 'NAC';
export type ISOEquipmentCode = '22G1' | '42G1' | '45G1' | '22R1' | '42R1' | '45R1' | '22GP' | '42GP' | '45GP' | '22RT' | '42RT' | '45RT';
export type WeightUnit = 'KGM' | 'LBR';
export type TemperatureUnit = 'CEL' | 'FAH';

// ==================== Address & Location ====================

export interface Address {
  street: string;
  streetNumber?: string;
  floor?: string;
  postCode?: string;
  POBox?: string;
  city: string;
  stateRegion?: string;
  countryCode: string; // ISO 3166-1 alpha-2
}

export interface Facility {
  facilityCode: string;
  facilityCodeListProvider: 'BIC' | 'SMDG';
}

export interface Location {
  locationName?: string;
  address?: Address;
  facility?: Facility;
  UNLocationCode?: string; // 5 characters (2 country + 3 location)
  carrierProprietaryAttributes?: {
    carrierLocationCode?: string;
  };
}

// ==================== Party Types ====================

export interface PartyAddress extends Address {
  UNLocationCode?: string;
}

export interface PartyContactDetail {
  name: string;
  phone?: string;
  email?: string;
}

export interface IdentifyingCode {
  codeListProvider: string;
  partyCode: string;
  codeListName?: string;
}

export interface TaxLegalReference {
  type: string;
  countryCode: string;
  value: string;
}

export interface Party {
  partyName: string;
  address?: PartyAddress;
  identifyingCodes?: IdentifyingCode[];
  taxLegalReferences?: TaxLegalReference[];
  partyContactDetails?: PartyContactDetail[];
  reference?: string;
}

export interface BookingAgent extends Party {}
export interface Shipper extends Party {
  purchaseOrderReferences?: string[];
}
export interface Consignee extends Party {
  purchaseOrderReferences?: string[];
}
export interface ServiceContractOwner extends Party {}
export interface CarrierBookingOffice {
  partyName: string;
  UNLocationCode: string;
  address?: Address;
  partyContactDetails?: PartyContactDetail[];
}

export interface OtherDocumentParty {
  party: Party;
  partyFunction: PartyFunction;
}

export interface DocumentParties {
  bookingAgent: BookingAgent;
  shipper?: Shipper;
  consignee?: Consignee;
  serviceContractOwner?: ServiceContractOwner;
  carrierBookingOffice?: CarrierBookingOffice;
  other?: OtherDocumentParty[];
}

// ==================== Equipment & Cargo ====================

export interface Weight {
  value: number;
  unit: WeightUnit;
}

export interface ActiveReeferSettings {
  temperatureSetpoint: number;
  temperatureUnit: TemperatureUnit;
  o2Setpoint?: number;
  co2Setpoint?: number;
  humiditySetpoint?: number;
  airExchangeSetpoint?: number;
  airExchangeUnit?: 'MQH' | 'FQH';
  isVentilationOpen?: boolean;
  isDrainholesOpen?: boolean;
  isColdTreatmentRequired?: boolean;
  isControlledAtmosphereRequired?: boolean;
  isPreCoolingRequired?: boolean;
  isGeneratorSetRequired?: boolean;
}

export interface Commodity {
  commodityType: string; // Description of goods
  HSCodes?: string[];
  cargoGrossWeight?: Weight;
  carrierProprietaryAttributes?: {
    carrierCommodityCode?: string; // 6-digit Maersk code
  };
}

export interface Reference {
  type: 'CR' | 'ECR' | 'AKG' | 'AEF';
  value: string;
}

export interface RequestedEquipment {
  ISOEquipmentCode: ISOEquipmentCode;
  units: number;
  containerPositionings?: Array<{
    dateTime?: string;
    location: Location;
  }>;
  emptyContainerPickup?: {
    dateTime?: string;
    depotReleaseLocation?: Location;
  };
  equipmentReferences?: string[];
  tareWeight?: Weight;
  cargoGrossWeight?: Weight;
  isShipperOwned: boolean;
  isNonOperatingReefer?: boolean;
  activeReeferSettings?: ActiveReeferSettings;
  references?: Reference[];
  commodities?: Commodity[];
}

// ==================== Shipment Locations ====================

export interface ShipmentLocation {
  location: Location;
  locationTypeCode: LocationTypeCode;
}

// ==================== Vessel & Transport ====================

export interface Vessel {
  name: string;
  vesselIMONumber?: string;
}

// ==================== Create Booking Request ====================

export interface CreateBookingRequest {
  // Required service types
  receiptTypeAtOrigin: ServiceType;
  deliveryTypeAtDestination: ServiceType;
  cargoMovementTypeAtOrigin: CargoMovementType;
  cargoMovementTypeAtDestination: CargoMovementType;

  // Contract reference (one required)
  serviceContractReference?: string;
  contractQuotationReference?: string;

  // Vessel/voyage details (optional for routing)
  vessel?: Vessel;
  carrierServiceCode?: string;
  carrierServiceName?: string;
  carrierExportVoyageNumber?: string;
  expectedDepartureDate?: string; // ISO date
  expectedArrivalAtPlaceOfDeliveryStartDate?: string;
  expectedArrivalAtPlaceOfDeliveryEndDate?: string;

  // Equipment substitution
  isEquipmentSubstitutionAllowed: boolean;
  isPartialLoadAllowed?: boolean;

  // Parties (required)
  documentParties: DocumentParties;

  // Locations (required)
  shipmentLocations: ShipmentLocation[];

  // Equipment and cargo (required)
  requestedEquipments: RequestedEquipment[];

  // Contact details
  partyContactDetails?: PartyContactDetail[];

  // References
  references?: Reference[];

  // Channel
  bookingChannelReference?: string;

  // Maersk extensions
  carrierProprietaryAttributes?: {
    cargoTypes?: Array<'DRY' | 'REEFER'>;
    reeferContainerConfiguration?: string;
  };
}

// ==================== Response Types ====================

export interface CreateBookingResponse {
  carrierBookingRequestReference: string;
  carrierProprietaryAttributes?: {
    preliminaryCarrierBookingReference?: string;
  };
}

export interface BookingCreationStatus {
  bookingStatus: BookingStatus | null;
  carrierBookingReference?: string;
  carrierBookingRequestReference?: string;
  carrierProprietaryAttributes?: {
    preliminaryCarrierBookingReference?: string;
    bookingRequestDateTime?: string;
  };
}

export interface ConfirmedEquipment {
  ISOEquipmentCode: ISOEquipmentCode;
  units: number;
  containerPositionings?: Array<{
    estimatedDateTime?: string;
    location: Location;
  }>;
  emptyContainerPickup?: {
    dateTime?: string;
    depotReleaseLocation?: Location;
  };
}

export interface Transport {
  transportPlanStage: 'PRC' | 'MNC' | 'ONC';
  transportPlanStageSequenceNumber: number;
  loadLocation: Location;
  dischargeLocation: Location;
  plannedDepartureDate: string;
  plannedArrivalDate: string;
  modeOfTransport?: string;
  vesselName?: string;
  vesselIMONumber?: string;
  carrierServiceCode?: string;
  carrierExportVoyageNumber?: string;
}

export interface ShipmentCutOffTime {
  cutOffDateTimeCode: 'DCO' | 'VCO' | 'FCO' | 'LCO' | 'EFC';
  cutOffDateTime: string;
}

export interface Booking extends Omit<CreateBookingRequest, 'requestedEquipments' | 'carrierProprietaryAttributes'> {
  // Booking identifiers
  carrierBookingRequestReference?: string;
  carrierBookingReference?: string;

  // Status fields
  bookingStatus: BookingStatus;
  amendedBookingStatus?: string;
  bookingCancellationStatus?: string;

  // Confirmed data (when status is CONFIRMED)
  requestedEquipments: RequestedEquipment[];
  confirmedEquipments?: ConfirmedEquipment[];
  transportPlan?: Transport[];
  shipmentCutOffTimes?: ShipmentCutOffTime[];

  // Terms
  termsAndConditions?: string;

  // Timestamps and carrier specific attributes
  carrierProprietaryAttributes?: {
    preliminaryCarrierBookingReference?: string;
    bookingRequestDateTime?: string;
    bookingUpdatedDateTime?: string;
    remark?: string;
    // Include the original CreateBookingRequest properties
    cargoTypes?: Array<'DRY' | 'REEFER'>;
    reeferContainerConfiguration?: string;
  };
}

// ==================== Update/Cancel Types ====================

export interface UpdateBookingRequest extends CreateBookingRequest {
  carrierBookingRequestReference?: string;
  carrierBookingReference?: string;
}

export interface CancelBookingRequest {
  reason?: 'CARGO_NOT_READY' | 'DOCUMENTATION_MISSING' | 'DUPLICATE_BOOKING'
         | 'EQUIPMENT_NOT_AVAILABLE' | 'LC_COMPATIBILITY' | 'ORDER_CANCELLED'
         | 'PRICE_NOT_SUITABLE' | 'SCHEDULE_NOT_SUITABLE' | 'REBOOKED'
         | 'TERMINAL_DEADLINES_NOT_SUITABLE' | 'OTHERS_CANCELLED_BY_CUSTOMER';
  bookingStatus?: 'CANCELLED';
  bookingCancellationStatus?: 'CANCELLATION_RECEIVED';
}

// ==================== Error Types ====================

export interface DetailedError {
  errorCode?: number;
  property?: string;
  value?: string;
  jsonPath?: string;
  errorCodeText: string;
  errorCodeMessage: string;
}

export interface ErrorResponse {
  httpMethod: string;
  requestUri: string;
  statusCode: number;
  statusCodeText: string;
  statusCodeMessage?: string;
  providerCorrelationReference?: string;
  errorDateTime: string;
  errors: DetailedError[];
}