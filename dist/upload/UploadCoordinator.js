"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UploadCoordinator = void 0;
const events_1 = require("events");
const form_data_1 = __importDefault(require("form-data"));
class UploadCoordinator extends events_1.EventEmitter {
    constructor(config) {
        super();
        this.activeUploads = new Map();
        this.config = config;
    }
    async coordinateUpload(session, context) {
        const uploadId = `upload_${session.id}`;
        try {
            // Initialize upload context
            const uploadContext = {
                session,
                context,
                startTime: Date.now(),
                progress: {
                    loaded: 0,
                    total: session.progress.total,
                    percentage: 0
                },
                streams: [],
                workers: [],
                completedStreams: 0,
                totalStreams: 0
            };
            this.activeUploads.set(uploadId, uploadContext);
            // Determine optimal strategy based on file size
            const strategy = this.determineUploadStrategy(session.progress.total);
            let result;
            switch (strategy) {
                case 'single-stream':
                    result = await this.executeSingleStreamUpload(uploadContext);
                    break;
                case 'multi-stream':
                    result = await this.executeMultiStreamUpload(uploadContext);
                    break;
                default:
                    throw new Error(`Unknown upload strategy: ${strategy}`);
            }
            this.activeUploads.delete(uploadId);
            return result;
        }
        catch (error) {
            this.activeUploads.delete(uploadId);
            throw error;
        }
    }
    determineUploadStrategy(fileSize) {
        if (fileSize < 50 * 1024 * 1024) { // < 50MB
            return 'single-stream';
        }
        else {
            return 'multi-stream';
        }
    }
    async executeSingleStreamUpload(uploadContext) {
        const { session, context } = uploadContext;
        // Create single stream
        const stream = context.streamManager.createFileStream(session.id);
        uploadContext.streams.push(stream);
        // Create form data
        const formData = new form_data_1.default();
        formData.append('appName', session.options.appName);
        formData.append('version', session.options.version);
        formData.append('platform', session.options.platform);
        formData.append('enableCompression', this.config.enableCompression.toString());
        if (session.options.releaseNotes) {
            formData.append('releaseNotes', session.options.releaseNotes);
        }
        formData.append('file', stream, {
            filename: session.options.filePath.split('/').pop(),
            contentType: this.config.enableCompression ? 'application/gzip' : 'application/octet-stream'
        });
        // Execute upload with bandwidth management
        return await this.executeUploadWithBandwidthControl(formData, session, context);
    }
    async executeMultiStreamUpload(uploadContext) {
        const { session, context } = uploadContext;
        // For large files, use single stream but with parallel background processing
        const stream = context.streamManager.createFileStream(session.id);
        uploadContext.streams = [stream];
        // Start parallel background tasks using workers
        const backgroundTasks = this.startBackgroundTasks(session, context);
        // Create form data for single stream upload
        const formData = new form_data_1.default();
        formData.append('appName', session.options.appName);
        formData.append('version', session.options.version);
        formData.append('platform', session.options.platform);
        formData.append('enableCompression', this.config.enableCompression.toString());
        if (session.options.releaseNotes) {
            formData.append('releaseNotes', session.options.releaseNotes);
        }
        formData.append('file', stream, {
            filename: session.options.filePath.split('/').pop(),
            contentType: this.config.enableCompression ? 'application/gzip' : 'application/octet-stream'
        });
        // Execute upload with bandwidth control
        const result = await this.executeUploadWithBandwidthControl(formData, session, context);
        // Wait for background tasks to complete
        await Promise.all(backgroundTasks);
        return result;
    }
    startBackgroundTasks(session, context) {
        const tasks = [];
        // Task 1: Calculate file hash in parallel
        const hashTask = context.workerPool.executeTask({
            id: `hash_${session.id}`,
            type: 'hash',
            data: {
                filePath: session.filePath,
                algorithm: 'sha256'
            },
            priority: 1,
            sessionId: session.id
        });
        tasks.push(hashTask);
        // Task 2: Validate file integrity
        const validateTask = hashTask.then((hashResult) => {
            return context.workerPool.executeTask({
                id: `validate_${session.id}`,
                type: 'validate',
                data: {
                    filePath: session.filePath,
                    expectedHash: hashResult.hash,
                    algorithm: 'sha256'
                },
                priority: 2,
                sessionId: session.id
            });
        });
        tasks.push(validateTask);
        // Task 3: Pre-compress file for faster uploads (if compression is enabled)
        if (this.config.enableCompression) {
            const compressTask = context.workerPool.executeTask({
                id: `compress_${session.id}`,
                type: 'compress',
                data: {
                    inputPath: session.filePath,
                    outputPath: `${session.filePath}.compressed`,
                    level: this.config.compressionLevel
                },
                priority: 3,
                sessionId: session.id
            });
            tasks.push(compressTask);
        }
        return tasks;
    }
    async executeUploadWithBandwidthControl(formData, session, context, streamIndex) {
        // Create HTTP client with bandwidth control
        const client = this.createBandwidthControlledClient(context.bandwidthManager);
        // Set up progress tracking
        const progressTracker = {
            loaded: 0,
            total: session.progress.total,
            startTime: Date.now()
        };
        try {
            const response = await client.post('/apps/upload', formData, {
                headers: {
                    ...formData.getHeaders(),
                    'Transfer-Encoding': 'chunked'
                },
                maxContentLength: Infinity,
                maxBodyLength: Infinity,
                timeout: 0,
                onUploadProgress: (progressEvent) => {
                    if (progressEvent.total) {
                        progressTracker.loaded = progressEvent.loaded;
                        progressTracker.total = progressEvent.total;
                        // Emit progress update
                        this.emit('progress', {
                            sessionId: session.id,
                            streamIndex,
                            loaded: progressTracker.loaded,
                            total: progressTracker.total,
                            percentage: Math.round((progressTracker.loaded * 100) / progressTracker.total),
                            speed: this.calculateSpeed(progressTracker),
                            eta: this.calculateETA(progressTracker)
                        });
                    }
                }
            });
            return response.data;
        }
        catch (error) {
            this.emit('error', {
                sessionId: session.id,
                streamIndex,
                error
            });
            throw error;
        }
    }
    createBandwidthControlledClient(bandwidthManager) {
        const axios = require('axios');
        return axios.create({
            timeout: 0,
            maxContentLength: Infinity,
            maxBodyLength: Infinity,
            // Add bandwidth throttling interceptor
            transformRequest: [(data) => {
                    if (bandwidthManager.isThrottlingEnabled()) {
                        return bandwidthManager.throttleStream(data);
                    }
                    return data;
                }]
        });
    }
    calculateSpeed(progress) {
        const elapsed = Date.now() - progress.startTime;
        return progress.loaded / (elapsed / 1000);
    }
    calculateETA(progress) {
        const speed = this.calculateSpeed(progress);
        const remaining = progress.total - progress.loaded;
        return remaining / speed;
    }
    getActiveUploads() {
        return Array.from(this.activeUploads.values());
    }
    getUploadContext(uploadId) {
        return this.activeUploads.get(uploadId);
    }
}
exports.UploadCoordinator = UploadCoordinator;
//# sourceMappingURL=UploadCoordinator.js.map