"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BandwidthManager = void 0;
const events_1 = require("events");
const stream_1 = require("stream");
class BandwidthManager extends events_1.EventEmitter {
    constructor(maxBandwidth, config = {}) {
        super();
        this.maxBandwidth = maxBandwidth || Infinity;
        this.burstSize = config.burstSize || this.maxBandwidth * 2; // 2 seconds of burst
        this.smoothingFactor = config.smoothingFactor || 0.1;
        this.throttlingEnabled = this.maxBandwidth !== Infinity;
        this.currentBandwidth = 0;
        this.lastUpdate = Date.now();
        this.tokenBucket = this.burstSize;
        if (this.isThrottlingEnabled()) {
            this.startBandwidthMonitoring();
        }
    }
    startBandwidthMonitoring() {
        setInterval(() => {
            this.updateBandwidth();
        }, 1000); // Update every second
    }
    updateBandwidth() {
        const now = Date.now();
        const elapsed = (now - this.lastUpdate) / 1000;
        // Refill token bucket
        const tokensToAdd = this.maxBandwidth * elapsed;
        this.tokenBucket = Math.min(this.burstSize, this.tokenBucket + tokensToAdd);
        this.lastUpdate = now;
        this.emit('bandwidthUpdate', {
            currentBandwidth: this.currentBandwidth,
            maxBandwidth: this.maxBandwidth,
            tokenBucket: this.tokenBucket,
            utilization: (this.currentBandwidth / this.maxBandwidth) * 100
        });
    }
    createThrottleStream() {
        if (!this.isThrottlingEnabled) {
            return new stream_1.Transform({
                transform(chunk, encoding, callback) {
                    callback(null, chunk);
                }
            });
        }
        return new stream_1.Transform({
            transform: (chunk, encoding, callback) => {
                this.throttleChunk(chunk, callback);
            }
        });
    }
    throttleChunk(chunk, callback) {
        const dataSize = chunk.length;
        if (dataSize <= this.tokenBucket) {
            // We have enough tokens, send immediately
            this.tokenBucket -= dataSize;
            this.currentBandwidth += dataSize;
            callback(null, chunk);
        }
        else {
            // Need to wait for more tokens
            const delay = this.calculateDelay(dataSize);
            setTimeout(() => {
                this.tokenBucket -= dataSize;
                this.currentBandwidth += dataSize;
                callback(null, chunk);
            }, delay);
        }
    }
    calculateDelay(dataSize) {
        const tokensNeeded = dataSize - this.tokenBucket;
        const timeToWait = (tokensNeeded / this.maxBandwidth) * 1000; // Convert to milliseconds
        return Math.max(0, timeToWait);
    }
    throttleStream(stream) {
        if (!this.isThrottlingEnabled) {
            return stream;
        }
        const throttleStream = this.createThrottleStream();
        return stream.pipe(throttleStream);
    }
    setBandwidthLimit(maxBandwidth) {
        this.maxBandwidth = maxBandwidth;
        this.throttlingEnabled = this.maxBandwidth !== Infinity;
        this.burstSize = this.maxBandwidth * 2;
        this.tokenBucket = this.burstSize;
        this.emit('bandwidthLimitChanged', maxBandwidth);
    }
    getBandwidthLimit() {
        return this.maxBandwidth;
    }
    getCurrentBandwidth() {
        return this.currentBandwidth;
    }
    getBandwidthUtilization() {
        return (this.currentBandwidth / this.maxBandwidth) * 100;
    }
    isThrottlingEnabled() {
        return this.throttlingEnabled;
    }
    pauseThrottling() {
        this.throttlingEnabled = false;
        this.emit('throttlingPaused');
    }
    resumeThrottling() {
        this.throttlingEnabled = true;
        this.emit('throttlingResumed');
    }
    getStats() {
        return {
            maxBandwidth: this.maxBandwidth,
            currentBandwidth: this.currentBandwidth,
            utilization: this.getBandwidthUtilization(),
            tokenBucket: this.tokenBucket,
            isThrottlingEnabled: this.throttlingEnabled
        };
    }
    async shutdown() {
        this.throttlingEnabled = false;
        this.emit('shutdown');
    }
}
exports.BandwidthManager = BandwidthManager;
//# sourceMappingURL=BandwidthManager.js.map