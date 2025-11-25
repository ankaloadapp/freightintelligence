import * as winston from 'winston';
import { v4 as uuidv4 } from 'uuid';
import { loggingConfig } from '../config';

// Create Winston logger instance
const logger = winston.createLogger({
  level: loggingConfig.level,
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json(),
  ),
  defaultMeta: { service: 'freight-api' },
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple(),
      ),
    }),
  ],
});

// Add Cloud Logging transport if enabled
if (loggingConfig.enableCloudLogging) {
  // In production, this would integrate with Google Cloud Logging
  logger.add(new winston.transports.Console({
    format: winston.format.json(),
  }));
}

// Correlation ID management
const correlationIds = new Map<string, string>();

export const generateCorrelationId = (): string => {
  return uuidv4();
};

export const setCorrelationId = (context: string, id: string): void => {
  correlationIds.set(context, id);
};

export const getCorrelationId = (context: string): string | undefined => {
  return correlationIds.get(context);
};

// Enhanced logging methods with correlation ID
export const logInfo = (message: string, meta?: any): void => {
  logger.info(message, {
    ...meta,
    correlationId: meta?.correlationId || generateCorrelationId(),
    timestamp: new Date().toISOString(),
  });
};

export const logError = (message: string, error?: Error, meta?: any): void => {
  logger.error(message, {
    ...meta,
    error: {
      message: error?.message,
      stack: error?.stack,
      name: error?.name,
    },
    correlationId: meta?.correlationId || generateCorrelationId(),
    timestamp: new Date().toISOString(),
  });
};

export const logWarning = (message: string, meta?: any): void => {
  logger.warn(message, {
    ...meta,
    correlationId: meta?.correlationId || generateCorrelationId(),
    timestamp: new Date().toISOString(),
  });
};

export const logDebug = (message: string, meta?: any): void => {
  logger.debug(message, {
    ...meta,
    correlationId: meta?.correlationId || generateCorrelationId(),
    timestamp: new Date().toISOString(),
  });
};

// API-specific logging
export const logApiRequest = (
  carrier: string,
  endpoint: string,
  method: string,
  correlationId: string,
  requestData?: any
): void => {
  logInfo('API Request', {
    carrier,
    endpoint,
    method,
    correlationId,
    requestData: loggingConfig.level === 'debug' ? requestData : undefined,
    type: 'API_REQUEST',
  });
};

export const logApiResponse = (
  carrier: string,
  endpoint: string,
  statusCode: number,
  responseTime: number,
  correlationId: string,
  responseData?: any
): void => {
  const level = statusCode >= 400 ? 'error' : 'info';
  logger[level]('API Response', {
    carrier,
    endpoint,
    statusCode,
    responseTime,
    correlationId,
    responseData: loggingConfig.level === 'debug' ? responseData : undefined,
    type: 'API_RESPONSE',
  });
};

// Performance logging
export const logPerformance = (
  operation: string,
  duration: number,
  meta?: any
): void => {
  logInfo('Performance Metric', {
    operation,
    duration,
    ...meta,
    type: 'PERFORMANCE',
  });
};

// Cache logging
export const logCacheHit = (key: string, meta?: any): void => {
  logDebug('Cache Hit', {
    key,
    ...meta,
    type: 'CACHE_HIT',
  });
};

export const logCacheMiss = (key: string, meta?: any): void => {
  logDebug('Cache Miss', {
    key,
    ...meta,
    type: 'CACHE_MISS',
  });
};

// Rate limiting logging
export const logRateLimitExceeded = (
  carrier: string,
  remaining: number,
  resetTime: Date
): void => {
  logWarning('Rate Limit Exceeded', {
    carrier,
    remaining,
    resetTime: resetTime.toISOString(),
    type: 'RATE_LIMIT_EXCEEDED',
  });
};

// Circuit breaker logging
export const logCircuitBreakerOpen = (carrier: string, failures: number): void => {
  logError('Circuit Breaker Open', undefined, {
    carrier,
    failures,
    type: 'CIRCUIT_BREAKER_OPEN',
  });
};

export const logCircuitBreakerClosed = (carrier: string): void => {
  logInfo('Circuit Breaker Closed', {
    carrier,
    type: 'CIRCUIT_BREAKER_CLOSED',
  });
};

// Metrics logging
export const logMetric = (
  metricName: string,
  value: number,
  unit: string,
  tags?: Record<string, string>
): void => {
  logInfo('Metric', {
    metricName,
    value,
    unit,
    tags,
    type: 'METRIC',
  });
};

export default {
  generateCorrelationId,
  setCorrelationId,
  getCorrelationId,
  logInfo,
  logError,
  logWarning,
  logDebug,
  logApiRequest,
  logApiResponse,
  logPerformance,
  logCacheHit,
  logCacheMiss,
  logRateLimitExceeded,
  logCircuitBreakerOpen,
  logCircuitBreakerClosed,
  logMetric,
};