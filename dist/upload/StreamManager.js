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
exports.StreamManager = void 0;
const events_1 = require("events");
const fs_1 = require("fs");
const zlib_1 = require("zlib");
const stream_1 = require("stream");
const util_1 = require("util");
const fs = __importStar(require("fs-extra"));
const pipelineAsync = (0, util_1.promisify)(stream_1.pipeline);
class StreamManager extends events_1.EventEmitter {
    constructor(config) {
        super();
        this.sessions = new Map();
        this.globalConfig = config;
    }
    async initializeSession(sessionId, filePath, config) {
        const stats = await fs.stat(filePath);
        const session = {
            id: sessionId,
            filePath,
            config,
            streams: new Map(),
            isPaused: false,
            isActive: false,
            totalSize: stats.size,
            processedSize: 0,
            startTime: Date.now()
        };
        this.sessions.set(sessionId, session);
        this.emit('sessionInitialized', sessionId, session);
    }
    createFileStream(sessionId, startByte = 0, endByte) {
        const session = this.sessions.get(sessionId);
        if (!session) {
            throw new Error(`Session ${sessionId} not found`);
        }
        const streamId = `file_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        // Create file read stream with range
        const fileStream = (0, fs_1.createReadStream)(session.filePath, {
            start: startByte,
            end: endByte
        });
        // Create progress tracking transform
        const progressStream = new stream_1.Transform({
            transform(chunk, encoding, callback) {
                session.processedSize += chunk.length;
                // Emit progress update
                this.emit('progress', {
                    loaded: session.processedSize,
                    total: session.totalSize,
                    percentage: Math.round((session.processedSize * 100) / session.totalSize),
                    streamId,
                    sessionId
                });
                callback(null, chunk);
            }
        });
        // Create compression stream if enabled
        let compressionStream = null;
        if (session.config.enableCompression) {
            compressionStream = (0, zlib_1.createGzip)({
                level: session.config.compressionLevel,
                chunkSize: session.config.bufferSize
            });
        }
        // Create final transform stream
        const finalStream = new stream_1.PassThrough();
        // Set up pipeline
        let pipelineStreams = [fileStream, progressStream];
        if (compressionStream) {
            pipelineStreams.push(compressionStream);
        }
        pipelineStreams.push(finalStream);
        // Handle pipeline errors
        pipelineStreams.forEach(stream => {
            stream.on('error', (error) => {
                this.emit('error', sessionId, error);
            });
        });
        // Store stream reference
        session.streams.set(streamId, finalStream);
        session.isActive = true;
        // Start the pipeline
        pipelineAsync(fileStream, progressStream, compressionStream || finalStream, finalStream).catch(error => {
            this.emit('error', sessionId, error);
        });
        return finalStream;
    }
    async pauseSession(sessionId) {
        const session = this.sessions.get(sessionId);
        if (!session)
            return;
        session.isPaused = true;
        // Pause all streams
        for (const stream of Array.from(session.streams.values())) {
            if (stream.pause) {
                stream.pause();
            }
        }
        this.emit('sessionPaused', sessionId);
    }
    async resumeSession(sessionId) {
        const session = this.sessions.get(sessionId);
        if (!session)
            return;
        session.isPaused = false;
        // Resume all streams
        for (const stream of Array.from(session.streams.values())) {
            if (stream.resume) {
                stream.resume();
            }
        }
        this.emit('sessionResumed', sessionId);
    }
    async cleanupSession(sessionId) {
        const session = this.sessions.get(sessionId);
        if (!session)
            return;
        // Destroy all streams
        for (const stream of Array.from(session.streams.values())) {
            if (stream.destroy) {
                stream.destroy();
            }
        }
        session.streams.clear();
        session.isActive = false;
        this.sessions.delete(sessionId);
        this.emit('sessionCleaned', sessionId);
    }
    getSession(sessionId) {
        return this.sessions.get(sessionId);
    }
    getAllSessions() {
        return Array.from(this.sessions.values());
    }
    getSessionStats(sessionId) {
        const session = this.sessions.get(sessionId);
        if (!session)
            return null;
        const elapsed = Date.now() - session.startTime;
        const speed = session.processedSize / (elapsed / 1000);
        const remaining = session.totalSize - session.processedSize;
        const eta = remaining / speed;
        return {
            totalSize: session.totalSize,
            processedSize: session.processedSize,
            percentage: Math.round((session.processedSize * 100) / session.totalSize),
            speed,
            eta
        };
    }
    async shutdown() {
        // Cleanup all sessions
        const sessionIds = Array.from(this.sessions.keys());
        await Promise.all(sessionIds.map(id => this.cleanupSession(id)));
    }
}
exports.StreamManager = StreamManager;
//# sourceMappingURL=StreamManager.js.map