import { EventEmitter } from 'events';
import { RetryConfig, RetryAttempt } from './types';
export declare class RetryManager extends EventEmitter {
    private retryQueue;
    private retryTimers;
    private config;
    constructor(maxAttempts?: number, baseDelay?: number, config?: Partial<RetryConfig>);
    scheduleRetry(sessionId: string, error?: Error): void;
    private calculateDelay;
    private executeRetry;
    cancelRetry(sessionId: string): void;
    getRetryInfo(sessionId: string): RetryAttempt | undefined;
    getAllRetries(): RetryAttempt[];
    getRetryStats(): {
        pendingRetries: number;
        nextRetryTime?: number;
        averageDelay: number;
    };
    updateConfig(newConfig: Partial<RetryConfig>): void;
    getConfig(): RetryConfig;
    clearAllRetries(): void;
    shutdown(): Promise<void>;
}
//# sourceMappingURL=RetryManager.d.ts.map