import * as functions from 'firebase-functions/v2';
import * as admin from 'firebase-admin';
import * as express from 'express';
import * as cors from 'cors';
import helmet from 'helmet';
import { 
  firebaseConfig, 
  securityConfig, 
  validateConfiguration,
  getEnabledCarriers,
  getEnabledAggregators,
  carriers,
  aggregators,
  monitoringConfig 
} from './config';
import { 
  QuoteRequest, 
  AggregatorQuoteRequest,
  ApiResponse,
  QuoteResponse,
  AggregatorQuoteResponse 
} from './types';
import { 
  validateQuoteRequest, 
  validateQuoteResponse,
  sanitizeString 
} from './utils/validators';
import { 
  logInfo, 
  logError, 
  generateCorrelationId,
  logApiRequest 
} from './utils/logger';
import { 
  getAllCacheStats, 
  flushCache 
} from './utils/cache';
import { 
  getAllRateLimitStatus, 
  initializeRateLimiter 
} from './utils/rateLimiter';
import { 
  getCircuitBreakerHealth 
} from './utils/circuitBreaker';

// Carrier Services
import { HapagLloydService } from './services/carriers/HapagLloydService';
// Import other carrier services as they are created
// import { MaerskService } from './services/carriers/MaerskService';
// import { CMACGMService } from './services/carriers/CMACGMService';
// import { MSCService } from './services/carriers/MSCService';

// Aggregator Services
// import { Project44Service } from './services/aggregators/Project44Service';
// import { FreightosService } from './services/aggregators/FreightosService';
// import { INTTRAService } from './services/aggregators/INTTRAService';

// Initialize Firebase Admin
admin.initializeApp();

// Validate configuration on startup
if (!validateConfiguration()) {
  logError('Invalid configuration, some features may not work correctly');
}

// Initialize rate limiters for all carriers
for (const [name, config] of Object.entries({ ...carriers, ...aggregators })) {
  if (config.enabled) {
    initializeRateLimiter(name, config);
  }
}

// Initialize carrier services
const carrierServices: Map<string, any> = new Map();

// Initialize enabled carriers
if (carriers.hapagLloyd.enabled) {
  carrierServices.set('hapagLloyd', new HapagLloydService(carriers.hapagLloyd));
}
// Add other carriers as they are implemented
// if (carriers.maersk.enabled) {
//   carrierServices.set('maersk', new MaerskService(carriers.maersk));
// }

// Create Express app
const app = express();

// Middleware
app.use(helmet());
app.use(cors({
  origin: securityConfig.corsOrigins,
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request ID middleware
app.use((req, res, next) => {
  const correlationId = req.headers['x-correlation-id'] as string || generateCorrelationId();
  req['correlationId'] = correlationId;
  res.setHeader('X-Correlation-Id', correlationId);
  
  logApiRequest(
    'API',
    req.path,
    req.method,
    correlationId,
    req.body
  );
  
  next();
});

// API Key validation middleware
const validateApiKey = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!securityConfig.enableApiKeyValidation) {
    return next();
  }
  
  const apiKey = req.headers[securityConfig.apiKeyHeader.toLowerCase()] as string;
  
  if (!apiKey) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'MISSING_API_KEY',
        message: 'API key is required',
      },
    });
  }
  
  // In production, validate against stored API keys
  // For now, we'll accept any non-empty key
  if (apiKey.length < 10) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'INVALID_API_KEY',
        message: 'Invalid API key',
      },
    });
  }
  
  next();
};

// Routes

// Health check endpoint
app.get(monitoringConfig.healthCheckEndpoint, async (req, res) => {
  const health = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    carriers: {} as any,
    circuitBreakers: getCircuitBreakerHealth(),
    cache: getAllCacheStats(),
    rateLimits: await getAllRateLimitStatus(),
  };
  
  // Check carrier health
  for (const [name, service] of carrierServices) {
    try {
      health.carriers[name] = await service.healthCheck();
    } catch (error) {
      health.carriers[name] = {
        healthy: false,
        carrier: name,
        error: (error as Error).message,
      };
    }
  }
  
  // Determine overall health
  const isHealthy = 
    health.circuitBreakers.healthy &&
    Object.values(health.carriers).some((c: any) => c.healthy);
  
  res.status(isHealthy ? 200 : 503).json(health);
});

// Metrics endpoint
app.get(monitoringConfig.metricsEndpoint, async (req, res) => {
  const metrics = {
    timestamp: new Date().toISOString(),
    cache: getAllCacheStats(),
    rateLimits: await getAllRateLimitStatus(),
    circuitBreakers: getCircuitBreakerHealth(),
  };
  
  res.json(metrics);
});

// Get quote from specific carrier
app.post('/api/carriers/:carrier/quote', validateApiKey, async (req, res) => {
  const correlationId = req['correlationId'];
  const carrierName = sanitizeString(req.params.carrier);
  
  try {
    // Validate request
    const validation = validateQuoteRequest(req.body);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request',
          details: validation.errors,
        },
        metadata: {
          requestId: correlationId,
          timestamp: new Date().toISOString(),
        },
      });
    }
    
    // Get carrier service
    const service = carrierServices.get(carrierName);
    if (!service) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'CARRIER_NOT_FOUND',
          message: `Carrier ${carrierName} not found or not enabled`,
        },
        metadata: {
          requestId: correlationId,
          timestamp: new Date().toISOString(),
        },
      });
    }
    
    // Add correlation ID to request
    const quoteRequest: QuoteRequest = {
      ...validation.value!,
      requestId: correlationId,
    };
    
    // Get quote from carrier
    const response = await service.getQuote(quoteRequest);
    
    res.status(response.success ? 200 : 400).json(response);
    
  } catch (error) {
    logError(`Error getting quote from ${carrierName}`, error as Error, { correlationId });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to process quote request',
      },
      metadata: {
        requestId: correlationId,
        timestamp: new Date().toISOString(),
      },
    });
  }
});

// Get quotes from all enabled carriers
app.post('/api/quotes', validateApiKey, async (req, res) => {
  const correlationId = req['correlationId'];
  
  try {
    // Validate request
    const validation = validateQuoteRequest(req.body);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request',
          details: validation.errors,
        },
        metadata: {
          requestId: correlationId,
          timestamp: new Date().toISOString(),
        },
      });
    }
    
    const quoteRequest: QuoteRequest = {
      ...validation.value!,
      requestId: correlationId,
    };
    
    // Get quotes from all enabled carriers in parallel
    const quotePromises: Promise<ApiResponse<QuoteResponse>>[] = [];
    const carrierNames: string[] = [];
    
    for (const [name, service] of carrierServices) {
      quotePromises.push(service.getQuote(quoteRequest));
      carrierNames.push(name);
    }
    
    // Wait for all quotes (with timeout)
    const timeout = 30000; // 30 seconds
    const results = await Promise.allSettled(
      quotePromises.map(p => 
        Promise.race([
          p,
          new Promise<ApiResponse<QuoteResponse>>((_, reject) => 
            setTimeout(() => reject(new Error('Timeout')), timeout)
          )
        ])
      )
    );
    
    // Collect successful quotes
    const quotes: QuoteResponse[] = [];
    const errors: any[] = [];
    
    results.forEach((result, index) => {
      if (result.status === 'fulfilled' && result.value.success) {
        quotes.push(result.value.data);
      } else {
        errors.push({
          carrier: carrierNames[index],
          error: result.status === 'rejected' 
            ? result.reason.message 
            : result.value.error,
        });
      }
    });
    
    // Sort quotes by price
    quotes.sort((a, b) => a.pricing.totalAmount - b.pricing.totalAmount);
    
    // Create aggregated response
    const aggregatedResponse: AggregatorQuoteResponse = {
      requestId: correlationId,
      quotes,
      summary: {
        totalQuotes: quotes.length,
        lowestPrice: quotes.length > 0 ? quotes[0].pricing.totalAmount : undefined,
        fastestTransit: quotes.length > 0 
          ? Math.min(...quotes.map(q => q.estimatedTransitTime))
          : undefined,
        averagePrice: quotes.length > 0
          ? quotes.reduce((sum, q) => sum + q.pricing.totalAmount, 0) / quotes.length
          : undefined,
      },
      processingTime: Date.now() - new Date(req['startTime'] || Date.now()).getTime(),
    };
    
    res.json({
      success: true,
      data: aggregatedResponse,
      errors: errors.length > 0 ? errors : undefined,
      metadata: {
        requestId: correlationId,
        timestamp: new Date().toISOString(),
        carriersQueried: carrierNames.length,
        successfulQuotes: quotes.length,
      },
    });
    
  } catch (error) {
    logError('Error getting aggregated quotes', error as Error, { correlationId });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to process quote request',
      },
      metadata: {
        requestId: correlationId,
        timestamp: new Date().toISOString(),
      },
    });
  }
});

// Get schedule from specific carrier
app.get('/api/carriers/:carrier/schedules', validateApiKey, async (req, res) => {
  const correlationId = req['correlationId'];
  const carrierName = sanitizeString(req.params.carrier);
  const { origin, destination, departureDate } = req.query;
  
  try {
    if (!origin || !destination) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'MISSING_PARAMETERS',
          message: 'Origin and destination are required',
        },
        metadata: {
          requestId: correlationId,
          timestamp: new Date().toISOString(),
        },
      });
    }
    
    const service = carrierServices.get(carrierName);
    if (!service) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'CARRIER_NOT_FOUND',
          message: `Carrier ${carrierName} not found or not enabled`,
        },
        metadata: {
          requestId: correlationId,
          timestamp: new Date().toISOString(),
        },
      });
    }
    
    const response = await service.getSchedule(
      origin as string,
      destination as string,
      departureDate as string
    );
    
    res.json(response);
    
  } catch (error) {
    logError(`Error getting schedule from ${carrierName}`, error as Error, { correlationId });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to get schedule',
      },
      metadata: {
        requestId: correlationId,
        timestamp: new Date().toISOString(),
      },
    });
  }
});

// Track shipment
app.get('/api/carriers/:carrier/track/:trackingNumber', validateApiKey, async (req, res) => {
  const correlationId = req['correlationId'];
  const carrierName = sanitizeString(req.params.carrier);
  const trackingNumber = sanitizeString(req.params.trackingNumber);
  const trackingType = (req.query.type as string) || 'CONTAINER';
  
  try {
    const service = carrierServices.get(carrierName);
    if (!service) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'CARRIER_NOT_FOUND',
          message: `Carrier ${carrierName} not found or not enabled`,
        },
        metadata: {
          requestId: correlationId,
          timestamp: new Date().toISOString(),
        },
      });
    }
    
    const response = await service.trackShipment(
      trackingNumber,
      trackingType as 'CONTAINER' | 'BL' | 'BOOKING'
    );
    
    res.json(response);
    
  } catch (error) {
    logError(`Error tracking shipment with ${carrierName}`, error as Error, { correlationId });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Failed to track shipment',
      },
      metadata: {
        requestId: correlationId,
        timestamp: new Date().toISOString(),
      },
    });
  }
});

// Cache management endpoints
app.post('/api/admin/cache/flush', validateApiKey, async (req, res) => {
  const { cacheType } = req.body;
  
  try {
    await flushCache(cacheType);
    
    res.json({
      success: true,
      message: `Cache ${cacheType || 'all'} flushed successfully`,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to flush cache',
    });
  }
});

app.get('/api/admin/cache/stats', validateApiKey, async (req, res) => {
  res.json({
    success: true,
    data: getAllCacheStats(),
  });
});

// List available carriers
app.get('/api/carriers', async (req, res) => {
  const enabledCarriers = getEnabledCarriers();
  const enabledAggregators = getEnabledAggregators();
  
  res.json({
    success: true,
    data: {
      carriers: enabledCarriers.map(name => ({
        id: name,
        name: carriers[name].name,
        enabled: true,
      })),
      aggregators: enabledAggregators.map(name => ({
        id: name,
        name: aggregators[name].name,
        enabled: true,
      })),
    },
  });
});

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  const correlationId = req['correlationId'];
  logError('Unhandled error', err, { correlationId });
  
  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
    },
    metadata: {
      requestId: correlationId,
      timestamp: new Date().toISOString(),
    },
  });
});

// Export Firebase Functions v2
export const api = functions.https.onRequest({
  region: firebaseConfig.region,
  maxInstances: firebaseConfig.maxInstances,
  minInstances: firebaseConfig.minInstances,
  timeoutSeconds: firebaseConfig.timeoutSeconds,
  memory: firebaseConfig.memory as any,
  cors: securityConfig.corsOrigins,
}, app);

// Scheduled function to clean up old cache entries
export const cleanupCache = functions.scheduler.onSchedule({
  schedule: 'every 6 hours',
  region: firebaseConfig.region,
  timeoutSeconds: 60,
  memory: '256MB',
}, async (context) => {
  logInfo('Starting cache cleanup');
  
  try {
    const stats = getAllCacheStats();
    logInfo('Cache stats before cleanup', stats);
    
    // Flush expired entries
    await flushCache();
    
    logInfo('Cache cleanup completed');
  } catch (error) {
    logError('Cache cleanup failed', error as Error);
  }
});

// Scheduled function to warm up cache with common routes
export const warmupCache = functions.scheduler.onSchedule({
  schedule: 'every day 06:00',
  region: firebaseConfig.region,
  timeoutSeconds: 300,
  memory: '512MB',
}, async (context) => {
  logInfo('Starting cache warmup');
  
  // Define common routes to warm up
  const commonRoutes = [
    { origin: 'CNSHA', destination: 'USLA', containerType: '40HDRY' },
    { origin: 'SGSIN', destination: 'NLRTM', containerType: '20DRY' },
    { origin: 'DEHAM', destination: 'USNYC', containerType: '40HDRY' },
    // Add more common routes
  ];
  
  try {
    for (const route of commonRoutes) {
      for (const [name, service] of carrierServices) {
        try {
          const request: QuoteRequest = {
            requestId: generateCorrelationId(),
            origin: {
              type: 'PORT',
              unlocode: route.origin,
              countryCode: route.origin.substring(0, 2),
            },
            destination: {
              type: 'PORT',
              unlocode: route.destination,
              countryCode: route.destination.substring(0, 2),
            },
            containers: [{
              type: route.containerType as any,
              quantity: 1,
              weight: 20000,
            }],
            cargo: {
              description: 'General Cargo',
            },
            isSpotQuote: true,
          };
          
          await service.getQuote(request);
          logInfo(`Cache warmed for ${name} - ${route.origin} to ${route.destination}`);
        } catch (error) {
          logError(`Failed to warm cache for ${name}`, error as Error);
        }
      }
    }
    
    logInfo('Cache warmup completed');
  } catch (error) {
    logError('Cache warmup failed', error as Error);
  }
});

// Export individual functions for testing
export { app, carrierServices };