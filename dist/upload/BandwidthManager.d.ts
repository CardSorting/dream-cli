import { EventEmitter } from 'events';
import { Transform } from 'stream';
import { BandwidthConfig } from './types';
export declare class BandwidthManager extends EventEmitter {
    private maxBandwidth;
    private burstSize;
    private smoothingFactor;
    private throttlingEnabled;
    private currentBandwidth;
    private lastUpdate;
    private tokenBucket;
    constructor(maxBandwidth?: number, config?: Partial<BandwidthConfig>);
    private startBandwidthMonitoring;
    private updateBandwidth;
    createThrottleStream(): Transform;
    private throttleChunk;
    private calculateDelay;
    throttleStream(stream: any): any;
    setBandwidthLimit(maxBandwidth: number): void;
    getBandwidthLimit(): number;
    getCurrentBandwidth(): number;
    getBandwidthUtilization(): number;
    isThrottlingEnabled(): boolean;
    pauseThrottling(): void;
    resumeThrottling(): void;
    getStats(): {
        maxBandwidth: number;
        currentBandwidth: number;
        utilization: number;
        tokenBucket: number;
        isThrottlingEnabled: boolean;
    };
    shutdown(): Promise<void>;
}
//# sourceMappingURL=BandwidthManager.d.ts.map