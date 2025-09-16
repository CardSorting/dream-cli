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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DreamBeesAPI = void 0;
const axios_1 = __importDefault(require("axios"));
const fs = __importStar(require("fs-extra"));
const path = __importStar(require("path"));
const events_1 = require("events");
const upload_1 = require("../upload");
class DreamBeesAPI extends events_1.EventEmitter {
    constructor(apiKey, baseURL) {
        super();
        this.apiKey = apiKey;
        this.baseURL = baseURL || process.env.DREAMBEES_API_URL || 'http://localhost:3000/api';
        this.client = axios_1.default.create({
            baseURL: this.baseURL,
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'User-Agent': 'dreambees-desktop-cli/1.0.0'
            },
            timeout: 30000
        });
        // Initialize upload manager with streaming-optimized configuration
        const uploadConfig = {
            maxConcurrentUploads: 2,
            maxWorkersPerUpload: 4, // Workers handle background tasks
            bufferSize: 5 * 1024 * 1024, // 5MB for internal processing only
            retryAttempts: 3,
            retryDelay: 2000,
            enableCompression: true,
            compressionLevel: 6,
            bandwidthLimit: undefined // No bandwidth limit by default
        };
        this.uploadManager = new upload_1.UploadManager(uploadConfig);
        this.setupUploadManagerEvents();
        this.setupErrorHandling();
    }
    setupUploadManagerEvents() {
        this.uploadManager.on('progress', (sessionId, progress) => {
            // Forward progress events to any listeners
            this.emit('progress', sessionId, progress);
        });
        this.uploadManager.on('sessionCompleted', (session, result) => {
            this.emit('uploadComplete', session, result);
        });
        this.uploadManager.on('sessionFailed', (session, error) => {
            this.emit('uploadFailed', session, error);
        });
    }
    // Add response interceptor for error handling
    setupErrorHandling() {
        this.client.interceptors.response.use((response) => response, (error) => {
            if (error.response) {
                const { status, data } = error.response;
                if (status === 401) {
                    throw new Error('Unauthorized: Invalid API key');
                }
                else if (status === 402) {
                    throw new Error('Payment required: Please upgrade your subscription');
                }
                else if (status === 429) {
                    throw new Error('Rate limit exceeded: Please try again later');
                }
                else if (data?.message) {
                    throw new Error(data.message);
                }
            }
            else if (error.code === 'ECONNREFUSED') {
                throw new Error('Connection failed: Unable to reach DreamBees servers');
            }
            else if (error.code === 'ENOTFOUND') {
                throw new Error('Network error: Unable to resolve DreamBees servers');
            }
            throw error;
        });
    }
    async getAccount() {
        const response = await this.client.get('/auth/account');
        return response.data;
    }
    async getApps() {
        const response = await this.client.get('/apps');
        return response.data;
    }
    async getApp(appName) {
        const response = await this.client.get(`/apps/${appName}`);
        return response.data;
    }
    async uploadApp(options) {
        const { appName, version, platform, filePath, releaseNotes, enableCompression = true, onProgress } = options;
        // Validate file exists
        if (!await fs.pathExists(filePath)) {
            throw new Error(`File not found: ${filePath}`);
        }
        // Get file stats
        const stats = await fs.stat(filePath);
        const fileSize = stats.size;
        // Check file size limit (100MB for free, 1GB for pro)
        const maxSize = 100 * 1024 * 1024; // 100MB default
        if (fileSize > maxSize) {
            throw new Error(`File too large: ${(fileSize / 1024 / 1024).toFixed(2)}MB (max: ${maxSize / 1024 / 1024}MB)`);
        }
        // Set up progress callback if provided
        if (onProgress) {
            this.uploadManager.on('progress', (sessionId, progress) => {
                onProgress(progress);
            });
        }
        // Use the advanced upload manager
        return this.uploadManager.uploadFile({
            appName,
            version,
            platform,
            filePath,
            releaseNotes,
            enableCompression,
            onProgress
        });
    }
    // Advanced upload management methods
    getUploadManager() {
        return this.uploadManager;
    }
    async pauseUpload(sessionId) {
        return this.uploadManager.pauseSession(sessionId);
    }
    async resumeUpload(sessionId) {
        return this.uploadManager.resumeSession(sessionId);
    }
    async cancelUpload(sessionId) {
        return this.uploadManager.cancelSession(sessionId);
    }
    getUploadSessions() {
        return this.uploadManager.getSessions();
    }
    getUploadSession(sessionId) {
        return this.uploadManager.getSession(sessionId);
    }
    async shutdown() {
        await this.uploadManager.shutdown();
    }
    async deleteApp(appName) {
        await this.client.delete(`/apps/${appName}`);
    }
    async getAppVersions(appName) {
        const response = await this.client.get(`/apps/${appName}/versions`);
        return response.data;
    }
    async deleteVersion(appName, version) {
        await this.client.delete(`/apps/${appName}/versions/${version}`);
    }
    async getJobStatus(jobId) {
        const response = await this.client.get(`/jobs/${jobId}`);
        return response.data;
    }
    async getLatestVersion(appName, platform) {
        const response = await this.client.get(`/check-update/${appName}/latest?platform=${platform}`);
        return response.data;
    }
    getContentType(filePath) {
        const ext = path.extname(filePath).toLowerCase();
        const contentTypes = {
            '.exe': 'application/x-msdownload',
            '.dmg': 'application/x-apple-diskimage',
            '.deb': 'application/vnd.debian.binary-package',
            '.appimage': 'application/x-executable',
            '.zip': 'application/zip',
            '.tar': 'application/x-tar',
            '.gz': 'application/gzip'
        };
        return contentTypes[ext] || 'application/octet-stream';
    }
}
exports.DreamBeesAPI = DreamBeesAPI;
//# sourceMappingURL=dreambees-api.js.map