/**
 * A token-bucket rate limiter.
 *
 * Supports configurable max tokens, refill rate, and refill interval.
 * Tokens are capped at maxTokens to prevent unbounded burst capacity.
 *
 * Issue: https://github.com/openclaw/test-bounty/issues/1
 */

export interface RateLimiterConfig {
    maxTokens: number;
    refillRate: number;       // tokens per second
    refillInterval: number;   // ms between refills
}

export class RateLimiter {
    private tokens: number;
    private readonly maxTokens: number;
    private readonly refillRate: number;
    private readonly refillInterval: number;
    private lastRefillTime: number;

    constructor(config: RateLimiterConfig) {
        this.maxTokens = config.maxTokens;
        this.refillRate = config.refillRate;
        this.refillInterval = config.refillInterval;
        this.tokens = config.maxTokens;
        this.lastRefillTime = Date.now();
    }

    /**
     * Attempt to consume `cost` tokens.
     * Returns true if the request is allowed, false if rate-limited.
     */
    consume(cost: number = 1): boolean {
        this.refill();

        if (this.tokens < cost) {
            return false;
        }

        this.tokens -= cost;
        return true;
    }

    /**
     * Refill tokens based on elapsed time.
     * Tokens are capped at maxTokens to prevent unbounded accumulation.
     */
    refill(): void {
        const now = Date.now();
        const elapsed = now - this.lastRefillTime;

        if (elapsed < this.refillInterval) {
            return;
        }

        const intervals = Math.floor(elapsed / this.refillInterval);
        this.tokens = Math.min(this.tokens + intervals * this.refillRate, this.maxTokens);

        this.lastRefillTime += intervals * this.refillInterval;
    }

    /** Get current token count (for monitoring). */
    getTokens(): number {
        return this.tokens;
    }

    /** Get max capacity. */
    getMaxTokens(): number {
        return this.maxTokens;
    }

    /** Reset to full capacity. */
    reset(): void {
        this.tokens = this.maxTokens;
        this.lastRefillTime = Date.now();
    }
}
