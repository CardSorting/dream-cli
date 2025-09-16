"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.UploadManager = void 0;
const events_1 = require("events");
const StreamManager_1 = require("./StreamManager");
const WorkerPool_1 = require("./WorkerPool");
const UploadCoordinator_1 = require("./UploadCoordinator");
const BandwidthManager_1 = require("./BandwidthManager");
const RetryManager_1 = require("./RetryManager");
class UploadManager extends events_1.EventEmitter {
    constructor(config = {}) {
        super();
        this.sessions = new Map();
        this.config = {
            maxConcurrentUploads: 3,
            maxWorkersPerUpload: 4, // Workers for background tasks
            bufferSize: 5 * 1024 * 1024, // 5MB for internal processing only
            retryAttempts: 3,
            retryDelay: 1000,
            enableCompression: true,
            compressionLevel: 6,
            ...config
        };
        this.streamManager = new StreamManager_1.StreamManager(this.config);
        this.workerPool = new WorkerPool_1.WorkerPool(this.config.maxWorkersPerUpload);
        this.uploadCoordinator = new UploadCoordinator_1.UploadCoordinator(this.config);
        this.bandwidthManager = new BandwidthManager_1.BandwidthManager(this.config.bandwidthLimit);
        this.retryManager = new RetryManager_1.RetryManager(this.config.retryAttempts, this.config.retryDelay);
        this.setupEventHandlers();
    }
    setupEventHandlers() {
        this.streamManager.on('progress', (sessionId, progress) => {
            this.updateSessionProgress(sessionId, progress);
        });
        this.streamManager.on('error', (sessionId, error) => {
            this.handleStreamError(sessionId, error);
        });
        this.workerPool.on('workerComplete', (workerId, result) => {
            this.handleWorkerComplete(workerId, result);
        });
        this.workerPool.on('workerError', (workerId, error) => {
            this.handleWorkerError(workerId, error);
        });
        this.retryManager.on('retry', (sessionId) => {
            this.retryUpload(sessionId);
        });
    }
    async uploadFile(options) {
        const sessionId = this.generateSessionId();
        const session = {
            id: sessionId,
            filePath: options.filePath,
            options,
            startTime: Date.now(),
            status: 'pending',
            progress: {
                loaded: 0,
                total: 0,
                percentage: 0
            },
            workers: [],
            retryCount: 0
        };
        this.sessions.set(sessionId, session);
        this.emit('sessionCreated', session);
        try {
            // Check if we can start this upload
            if (this.getActiveSessions().length >= this.config.maxConcurrentUploads) {
                this.emit('sessionQueued', session);
                await this.waitForSlot();
            }
            return await this.executeUpload(session);
        }
        catch (error) {
            session.status = 'failed';
            session.error = error instanceof Error ? error.message : 'Unknown error';
            this.emit('sessionFailed', session, error);
            throw error;
        }
    }
    async executeUpload(session) {
        session.status = 'active';
        this.emit('sessionStarted', session);
        try {
            // Get file stats
            const fs = await Promise.resolve().then(() => __importStar(require('fs-extra')));
            const stats = await fs.stat(session.filePath);
            session.progress.total = stats.size;
            // Initialize stream manager for this session
            await this.streamManager.initializeSession(session.id, session.filePath, {
                bufferSize: this.config.bufferSize,
                enableCompression: this.config.enableCompression,
                compressionLevel: this.config.compressionLevel
            });
            // Allocate workers for this upload
            const workers = await this.workerPool.allocateWorkers(this.config.maxWorkersPerUpload);
            session.workers = workers.map((w) => w.id);
            // Start parallel streaming
            const result = await this.uploadCoordinator.coordinateUpload(session, {
                streamManager: this.streamManager,
                workerPool: this.workerPool,
                bandwidthManager: this.bandwidthManager
            });
            session.status = 'completed';
            this.emit('sessionCompleted', session, result);
            // Cleanup
            await this.cleanupSession(session.id);
            return result;
        }
        catch (error) {
            session.status = 'failed';
            session.error = error instanceof Error ? error.message : 'Unknown error';
            this.emit('sessionFailed', session, error);
            // Attempt retry if configured
            if (session.retryCount < this.config.retryAttempts) {
                this.retryManager.scheduleRetry(session.id);
            }
            throw error;
        }
    }
    async retryUpload(sessionId) {
        const session = this.sessions.get(sessionId);
        if (!session)
            return;
        session.retryCount++;
        session.status = 'pending';
        session.error = undefined;
        this.emit('sessionRetrying', session);
        try {
            await this.executeUpload(session);
        }
        catch (error) {
            if (session.retryCount >= this.config.retryAttempts) {
                session.status = 'failed';
                this.emit('sessionFailed', session, error);
            }
        }
    }
    updateSessionProgress(sessionId, progress) {
        const session = this.sessions.get(sessionId);
        if (session) {
            session.progress = progress;
            this.emit('progress', sessionId, progress);
        }
    }
    handleStreamError(sessionId, error) {
        const session = this.sessions.get(sessionId);
        if (session) {
            session.status = 'failed';
            session.error = error.message;
            this.emit('error', sessionId, error);
        }
    }
    handleWorkerComplete(workerId, result) {
        // Find session using this worker
        for (const session of Array.from(this.sessions.values())) {
            if (session.workers.includes(workerId)) {
                this.emit('workerComplete', session.id, workerId, result);
                break;
            }
        }
    }
    handleWorkerError(workerId, error) {
        // Find session using this worker
        for (const session of Array.from(this.sessions.values())) {
            if (session.workers.includes(workerId)) {
                this.emit('workerError', session.id, workerId, error);
                break;
            }
        }
    }
    async waitForSlot() {
        return new Promise((resolve) => {
            const checkSlot = () => {
                if (this.getActiveSessions().length < this.config.maxConcurrentUploads) {
                    resolve();
                }
                else {
                    setTimeout(checkSlot, 100);
                }
            };
            checkSlot();
        });
    }
    async cleanupSession(sessionId) {
        const session = this.sessions.get(sessionId);
        if (!session)
            return;
        // Release workers
        await this.workerPool.releaseWorkers(session.workers);
        // Cleanup stream manager
        await this.streamManager.cleanupSession(sessionId);
        // Remove session
        this.sessions.delete(sessionId);
    }
    getActiveSessions() {
        return Array.from(this.sessions.values()).filter(s => s.status === 'active');
    }
    generateSessionId() {
        return `upload_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
    // Public methods for monitoring and control
    getSessions() {
        return Array.from(this.sessions.values());
    }
    getSession(sessionId) {
        return this.sessions.get(sessionId);
    }
    async pauseSession(sessionId) {
        const session = this.sessions.get(sessionId);
        if (session && session.status === 'active') {
            session.status = 'paused';
            await this.streamManager.pauseSession(sessionId);
            this.emit('sessionPaused', session);
        }
    }
    async resumeSession(sessionId) {
        const session = this.sessions.get(sessionId);
        if (session && session.status === 'paused') {
            session.status = 'active';
            await this.streamManager.resumeSession(sessionId);
            this.emit('sessionResumed', session);
        }
    }
    async cancelSession(sessionId) {
        const session = this.sessions.get(sessionId);
        if (session) {
            session.status = 'cancelled';
            await this.cleanupSession(sessionId);
            this.emit('sessionCancelled', session);
        }
    }
    async shutdown() {
        // Cancel all active sessions
        for (const session of Array.from(this.sessions.values())) {
            if (session.status === 'active' || session.status === 'pending') {
                await this.cancelSession(session.id);
            }
        }
        // Shutdown components
        await this.streamManager.shutdown();
        await this.workerPool.shutdown();
        await this.bandwidthManager.shutdown();
    }
}
exports.UploadManager = UploadManager;
//# sourceMappingURL=UploadManager.js.map