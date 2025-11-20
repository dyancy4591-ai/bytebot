import { Logger } from '@nestjs/common';

export interface RetryOptions {
  maxRetries?: number;
  initialDelayMs?: number;
  maxDelayMs?: number;
  backoffMultiplier?: number;
  jitterFactor?: number;
  onRetry?: (error: Error, attempt: number, delayMs: number) => void;
}

export class RateLimitError extends Error {
  constructor(
    message: string,
    public readonly retryAfter?: number,
  ) {
    super(message);
    this.name = 'RateLimitError';
  }
}

/**
 * Checks if an error is a rate limit error
 */
export function isRateLimitError(error: any): boolean {
  if (!error) return false;

  // Check error message for rate limit indicators
  const errorMessage = error.message?.toLowerCase() || '';
  const errorString = error.toString?.()?.toLowerCase() || '';

  const rateLimitIndicators = [
    'rate limit',
    'rate_limit',
    'ratelimit',
    'quota exceeded',
    'quota_exceeded',
    'resource_exhausted',
    'resourceexhausted',
    'too many requests',
    '429',
  ];

  const hasRateLimitMessage = rateLimitIndicators.some(
    (indicator) =>
      errorMessage.includes(indicator) || errorString.includes(indicator),
  );

  // Check HTTP status code
  const statusCode = error.status || error.statusCode || error.code;
  const isStatus429 = statusCode === 429 || statusCode === '429';

  // Check error code/type
  const errorCode = error.code?.toString().toLowerCase() || '';
  const errorType = error.type?.toString().toLowerCase() || '';
  const hasRateLimitCode =
    errorCode.includes('resource_exhausted') ||
    errorCode.includes('rate_limit') ||
    errorType.includes('rate_limit');

  return hasRateLimitMessage || isStatus429 || hasRateLimitCode;
}

/**
 * Checks if an error is retryable (rate limit or transient network error)
 */
export function isRetryableError(error: any): boolean {
  if (isRateLimitError(error)) {
    return true;
  }

  // Check for transient network errors
  const errorMessage = error.message?.toLowerCase() || '';
  const transientErrors = [
    'econnreset',
    'econnrefused',
    'etimedout',
    'network error',
    'socket hang up',
    'internal server error',
    '500',
    '502',
    '503',
    '504',
  ];

  return transientErrors.some((indicator) => errorMessage.includes(indicator));
}

/**
 * Calculates delay with exponential backoff and jitter
 */
function calculateDelay(
  attempt: number,
  options: Required<RetryOptions>,
): number {
  const exponentialDelay =
    options.initialDelayMs * Math.pow(options.backoffMultiplier, attempt - 1);
  const cappedDelay = Math.min(exponentialDelay, options.maxDelayMs);

  // Add jitter to prevent thundering herd
  const jitter = cappedDelay * options.jitterFactor * (Math.random() - 0.5);
  const finalDelay = Math.max(0, cappedDelay + jitter);

  return Math.round(finalDelay);
}

/**
 * Sleeps for the specified duration
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Retries an async function with exponential backoff
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const defaultOptions: Required<RetryOptions> = {
    maxRetries: 5,
    initialDelayMs: 1000,
    maxDelayMs: 32000,
    backoffMultiplier: 2,
    jitterFactor: 0.25,
    onRetry: () => {},
  };

  const opts = { ...defaultOptions, ...options };

  let lastError: Error;

  for (let attempt = 1; attempt <= opts.maxRetries + 1; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;

      // If this is the last attempt, throw the error
      if (attempt > opts.maxRetries) {
        throw error;
      }

      // Check if error is retryable
      if (!isRetryableError(error)) {
        throw error;
      }

      // Calculate delay
      const delayMs = calculateDelay(attempt, opts);

      // Call retry callback
      opts.onRetry(error, attempt, delayMs);

      // Wait before retrying
      await sleep(delayMs);
    }
  }

  throw lastError!;
}

/**
 * Creates a throttled function that ensures minimum delay between calls
 */
export class RequestThrottler {
  private lastRequestTime = 0;
  private readonly logger: Logger;

  constructor(
    private readonly minDelayMs: number,
    loggerContext: string,
  ) {
    this.logger = new Logger(loggerContext);
  }

  async throttle(): Promise<void> {
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;

    if (timeSinceLastRequest < this.minDelayMs) {
      const waitTime = this.minDelayMs - timeSinceLastRequest;
      this.logger.debug(`Throttling request, waiting ${waitTime}ms`);
      await sleep(waitTime);
    }

    this.lastRequestTime = Date.now();
  }
}
