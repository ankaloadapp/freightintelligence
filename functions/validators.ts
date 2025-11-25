import * as Joi from 'joi';
import { 
  QuoteRequest, 
  Location, 
  ContainerSpecification,
  CargoDetails,
  ContainerType 
} from '../types';

// Location validation schema
const locationSchema = Joi.object({
  type: Joi.string().valid('PORT', 'INLAND', 'DOOR').required(),
  unlocode: Joi.string().length(5).uppercase(),
  rkstCode: Joi.string(),
  geoId: Joi.string(),
  countryCode: Joi.string().length(2).uppercase().required(),
  cityName: Joi.string(),
  portName: Joi.string(),
  postalCode: Joi.string(),
  coordinates: Joi.object({
    latitude: Joi.number().min(-90).max(90),
    longitude: Joi.number().min(-180).max(180),
  }),
  address: Joi.object({
    street: Joi.string().required(),
    city: Joi.string().required(),
    state: Joi.string(),
    country: Joi.string().required(),
    postalCode: Joi.string().required(),
  }),
}).or('unlocode', 'rkstCode', 'geoId', 'address');

// Container specification schema
const containerSpecificationSchema = Joi.object({
  type: Joi.string().valid(
    '20DRY', '20REEFER', '20OPENTOP', '20FLATRACK',
    '40DRY', '40REEFER', '40OPENTOP', '40FLATRACK',
    '40HDRY', '40HREEFER', '45HDRY'
  ).required(),
  quantity: Joi.number().integer().min(1).max(100).required(),
  weight: Joi.number().positive().required(),
  weightUnit: Joi.string().valid('KG', 'LBS', 'MT').default('KG'),
  volume: Joi.number().positive(),
  volumeUnit: Joi.string().valid('CBM', 'CFT').default('CBM'),
  isReefer: Joi.boolean(),
  reeferSettings: Joi.when('isReefer', {
    is: true,
    then: Joi.object({
      temperature: Joi.number().required(),
      temperatureUnit: Joi.string().valid('C', 'F').required(),
      humidity: Joi.number().min(0).max(100),
      ventilation: Joi.number().min(0).max(100),
    }).required(),
    otherwise: Joi.forbidden(),
  }),
  hazmat: Joi.object({
    unNumber: Joi.string().required(),
    imoClass: Joi.string().required(),
    packingGroup: Joi.string().required(),
    flashPoint: Joi.number(),
    emergencyContact: Joi.string().required(),
  }),
});

// Cargo details schema
const cargoDetailsSchema = Joi.object({
  description: Joi.string().max(500).required(),
  hsCode: Joi.string().pattern(/^\d{6,10}$/),
  value: Joi.number().positive(),
  currency: Joi.string().length(3).uppercase(),
  commodityType: Joi.string(),
  specialHandling: Joi.array().items(Joi.string()),
  documents: Joi.array().items(Joi.string()),
});

// Quote request validation schema
export const quoteRequestSchema = Joi.object({
  requestId: Joi.string().uuid(),
  origin: locationSchema.required(),
  destination: locationSchema.required(),
  containers: Joi.array().items(containerSpecificationSchema).min(1).required(),
  cargo: cargoDetailsSchema.required(),
  departureDate: Joi.date().iso().min('now'),
  arrivalDateRequested: Joi.date().iso().greater(Joi.ref('departureDate')),
  serviceLevel: Joi.string().valid('STANDARD', 'EXPRESS', 'ECONOMY'),
  incoTerms: Joi.string().valid(
    'FOB', 'CIF', 'CFR', 'EXW', 'FCA', 'CPT', 'CIP', 'DAP', 'DPU', 'DDP'
  ),
  isSpotQuote: Joi.boolean().default(true),
  customerReference: Joi.string().max(100),
  specialRequirements: Joi.array().items(Joi.string()),
});

// Aggregator quote request schema
export const aggregatorQuoteRequestSchema = quoteRequestSchema.keys({
  carriers: Joi.array().items(Joi.string()),
  maxResults: Joi.number().integer().min(1).max(50),
  sortBy: Joi.string().valid('PRICE', 'TRANSIT_TIME', 'RELIABILITY'),
});

// Validation functions
export const validateQuoteRequest = (data: any): { 
  valid: boolean; 
  value?: QuoteRequest; 
  errors?: string[] 
} => {
  const { error, value } = quoteRequestSchema.validate(data, {
    abortEarly: false,
    stripUnknown: true,
  });
  
  if (error) {
    return {
      valid: false,
      errors: error.details.map(detail => detail.message),
    };
  }
  
  return {
    valid: true,
    value,
  };
};

export const validateLocation = (data: any): {
  valid: boolean;
  value?: Location;
  errors?: string[]
} => {
  const { error, value } = locationSchema.validate(data, {
    abortEarly: false,
    stripUnknown: true,
  });
  
  if (error) {
    return {
      valid: false,
      errors: error.details.map(detail => detail.message),
    };
  }
  
  return {
    valid: true,
    value,
  };
};

export const validateContainerSpecification = (data: any): {
  valid: boolean;
  value?: ContainerSpecification;
  errors?: string[]
} => {
  const { error, value } = containerSpecificationSchema.validate(data, {
    abortEarly: false,
    stripUnknown: true,
  });
  
  if (error) {
    return {
      valid: false,
      errors: error.details.map(detail => detail.message),
    };
  }
  
  return {
    valid: true,
    value,
  };
};

// Custom validators
export const validateUnLocode = (code: string): boolean => {
  // UN/LOCODE format: 2 letter country code + 3 character location code
  const pattern = /^[A-Z]{2}[A-Z0-9]{3}$/;
  return pattern.test(code);
};

export const validateContainerType = (type: string): boolean => {
  const validTypes: ContainerType[] = [
    '20DRY', '20REEFER', '20OPENTOP', '20FLATRACK',
    '40DRY', '40REEFER', '40OPENTOP', '40FLATRACK',
    '40HDRY', '40HREEFER', '45HDRY'
  ];
  return validTypes.includes(type as ContainerType);
};

export const validateHSCode = (code: string): boolean => {
  // HS Code: 6-10 digits
  const pattern = /^\d{6,10}$/;
  return pattern.test(code);
};

export const validateIMOClass = (imoClass: string): boolean => {
  // IMO hazard classes: 1-9 with optional subdivisions
  const validClasses = [
    '1', '1.1', '1.2', '1.3', '1.4', '1.5', '1.6',
    '2', '2.1', '2.2', '2.3',
    '3', '4', '4.1', '4.2', '4.3',
    '5', '5.1', '5.2',
    '6', '6.1', '6.2',
    '7', '8', '9'
  ];
  return validClasses.includes(imoClass);
};

export const validateEmail = (email: string): boolean => {
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return pattern.test(email);
};

export const validatePhoneNumber = (phone: string): boolean => {
  // Basic international phone number validation
  const pattern = /^\+?[1-9]\d{1,14}$/;
  return pattern.test(phone.replace(/[\s()-]/g, ''));
};

// Response validation schemas
export const quoteResponseSchema = Joi.object({
  quoteId: Joi.string().required(),
  requestId: Joi.string().required(),
  carrier: Joi.object({
    name: Joi.string().required(),
    scac: Joi.string().length(4),
    logo: Joi.string().uri(),
    rating: Joi.number().min(0).max(5),
  }).required(),
  status: Joi.string().valid('SUCCESS', 'PENDING', 'FAILED', 'EXPIRED').required(),
  validUntil: Joi.date().iso().required(),
  pricing: Joi.object({
    currency: Joi.string().length(3).required(),
    totalAmount: Joi.number().positive().required(),
    baseFreight: Joi.number().positive().required(),
    surcharges: Joi.array().items(
      Joi.object({
        type: Joi.string().required(),
        description: Joi.string().required(),
        amount: Joi.number().required(),
        currency: Joi.string().length(3).required(),
        basis: Joi.string(),
      })
    ).required(),
    taxes: Joi.array().items(
      Joi.object({
        type: Joi.string().required(),
        rate: Joi.number().required(),
        amount: Joi.number().required(),
        currency: Joi.string().length(3).required(),
      })
    ),
    discounts: Joi.array().items(
      Joi.object({
        type: Joi.string().required(),
        description: Joi.string().required(),
        amount: Joi.number().required(),
        percentage: Joi.number().min(0).max(100),
      })
    ),
    paymentTerms: Joi.string(),
  }).required(),
  route: Joi.object({
    origin: Joi.object({
      port: Joi.string().required(),
      terminal: Joi.string(),
      unlocode: Joi.string().required(),
      country: Joi.string().required(),
      arrivalDate: Joi.date().iso(),
      departureDate: Joi.date().iso(),
    }).required(),
    destination: Joi.object({
      port: Joi.string().required(),
      terminal: Joi.string(),
      unlocode: Joi.string().required(),
      country: Joi.string().required(),
      arrivalDate: Joi.date().iso(),
      departureDate: Joi.date().iso(),
    }).required(),
    vessels: Joi.array().items(
      Joi.object({
        name: Joi.string().required(),
        imo: Joi.string(),
        voyage: Joi.string(),
        flag: Joi.string(),
        operator: Joi.string(),
      })
    ),
    transshipments: Joi.array().items(
      Joi.object({
        port: Joi.string().required(),
        terminal: Joi.string(),
        unlocode: Joi.string().required(),
        country: Joi.string().required(),
        arrivalDate: Joi.date().iso(),
        departureDate: Joi.date().iso(),
      })
    ),
    totalDistance: Joi.number().positive(),
    schedule: Joi.object({
      cutoffDate: Joi.date().iso().required(),
      vgmCutoff: Joi.date().iso(),
      documentCutoff: Joi.date().iso(),
      departureDate: Joi.date().iso().required(),
      arrivalDate: Joi.date().iso().required(),
      service: Joi.string(),
      weeklyFrequency: Joi.number().integer().min(1).max(7),
    }).required(),
  }).required(),
  estimatedTransitTime: Joi.number().positive().required(),
  equipment: Joi.object({
    available: Joi.boolean().required(),
    containers: Joi.array().items(
      Joi.object({
        type: Joi.string().required(),
        available: Joi.number().integer().min(0).required(),
        allocated: Joi.number().integer().min(0).required(),
      })
    ).required(),
  }).required(),
  bookingLink: Joi.string().uri(),
  errors: Joi.array().items(
    Joi.object({
      code: Joi.string().required(),
      message: Joi.string().required(),
      field: Joi.string(),
      severity: Joi.string().valid('ERROR', 'WARNING', 'INFO').required(),
    })
  ),
  metadata: Joi.object().pattern(Joi.string(), Joi.any()),
});

export const validateQuoteResponse = (data: any): {
  valid: boolean;
  value?: any;
  errors?: string[]
} => {
  const { error, value } = quoteResponseSchema.validate(data, {
    abortEarly: false,
    stripUnknown: true,
  });
  
  if (error) {
    return {
      valid: false,
      errors: error.details.map(detail => detail.message),
    };
  }
  
  return {
    valid: true,
    value,
  };
};

// Sanitization functions
export const sanitizeString = (str: string): string => {
  return str.trim().replace(/[<>]/g, '');
};

export const sanitizeNumber = (num: any): number | null => {
  const parsed = parseFloat(num);
  return isNaN(parsed) ? null : parsed;
};

export const sanitizeDate = (date: any): string | null => {
  const parsed = new Date(date);
  return isNaN(parsed.getTime()) ? null : parsed.toISOString();
};

// Export all validators
export default {
  quoteRequestSchema,
  aggregatorQuoteRequestSchema,
  quoteResponseSchema,
  validateQuoteRequest,
  validateLocation,
  validateContainerSpecification,
  validateUnLocode,
  validateContainerType,
  validateHSCode,
  validateIMOClass,
  validateEmail,
  validatePhoneNumber,
  validateQuoteResponse,
  sanitizeString,
  sanitizeNumber,
  sanitizeDate,
};