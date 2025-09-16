"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RetryManager = void 0;
const events_1 = require("events");
class RetryManager extends events_1.EventEmitter {
    constructor(maxAttempts = 3, baseDelay = 1000, config = {}) {
        super();
        this.retryQueue = new Map();
        this.retryTimers = new Map();
        this.config = {
            maxAttempts,
            baseDelay,
            maxDelay: config.maxDelay || 30000, // 30 seconds max
            backoffMultiplier: config.backoffMultiplier || 2,
            jitter: config.jitter !== false, // Default to true
            ...config
        };
    }
    scheduleRetry(sessionId, error) {
        const existingAttempt = this.retryQueue.get(sessionId);
        const attempt = existingAttempt ? existingAttempt.attempt + 1 : 1;
        if (attempt > this.config.maxAttempts) {
            this.emit('maxRetriesExceeded', sessionId, attempt, error);
            return;
        }
        const delay = this.calculateDelay(attempt);
        const nextRetryTime = Date.now() + delay;
        const retryAttempt = {
            sessionId,
            attempt,
            nextRetryTime,
            error,
            config: this.config
        };
        this.retryQueue.set(sessionId, retryAttempt);
        // Clear existing timer if any
        const existingTimer = this.retryTimers.get(sessionId);
        if (existingTimer) {
            clearTimeout(existingTimer);
        }
        // Schedule retry
        const timer = setTimeout(() => {
            this.executeRetry(sessionId);
        }, delay);
        this.retryTimers.set(sessionId, timer);
        this.emit('retryScheduled', {
            sessionId,
            attempt,
            delay,
            nextRetryTime,
            error
        });
    }
    calculateDelay(attempt) {
        // Exponential backoff with jitter
        let delay = this.config.baseDelay * Math.pow(this.config.backoffMultiplier, attempt - 1);
        // Cap at max delay
        delay = Math.min(delay, this.config.maxDelay);
        // Add jitter to prevent thundering herd
        if (this.config.jitter) {
            const jitterRange = delay * 0.1; // 10% jitter
            const jitter = (Math.random() - 0.5) * 2 * jitterRange;
            delay += jitter;
        }
        return Math.max(0, delay);
    }
    executeRetry(sessionId) {
        const retryAttempt = this.retryQueue.get(sessionId);
        if (!retryAttempt) {
            return;
        }
        // Clean up
        this.retryQueue.delete(sessionId);
        this.retryTimers.delete(sessionId);
        this.emit('retry', sessionId, retryAttempt.attempt);
    }
    cancelRetry(sessionId) {
        const timer = this.retryTimers.get(sessionId);
        if (timer) {
            clearTimeout(timer);
            this.retryTimers.delete(sessionId);
        }
        const retryAttempt = this.retryQueue.get(sessionId);
        if (retryAttempt) {
            this.retryQueue.delete(sessionId);
            this.emit('retryCancelled', sessionId, retryAttempt.attempt);
        }
    }
    getRetryInfo(sessionId) {
        return this.retryQueue.get(sessionId);
    }
    getAllRetries() {
        return Array.from(this.retryQueue.values());
    }
    getRetryStats() {
        const retries = this.getAllRetries();
        const now = Date.now();
        const nextRetryTime = retries.length > 0
            ? Math.min(...retries.map(r => r.nextRetryTime))
            : undefined;
        const averageDelay = retries.length > 0
            ? retries.reduce((sum, r) => sum + (r.nextRetryTime - now), 0) / retries.length
            : 0;
        return {
            pendingRetries: retries.length,
            nextRetryTime,
            averageDelay: Math.max(0, averageDelay)
        };
    }
    updateConfig(newConfig) {
        this.config = { ...this.config, ...newConfig };
        this.emit('configUpdated', this.config);
    }
    getConfig() {
        return { ...this.config };
    }
    clearAllRetries() {
        // Clear all timers
        for (const timer of Array.from(this.retryTimers.values())) {
            clearTimeout(timer);
        }
        this.retryTimers.clear();
        this.retryQueue.clear();
        this.emit('allRetriesCleared');
    }
    async shutdown() {
        this.clearAllRetries();
        this.emit('shutdown');
    }
}
exports.RetryManager = RetryManager;
//# sourceMappingURL=RetryManager.js.map