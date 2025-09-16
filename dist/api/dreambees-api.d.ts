import { EventEmitter } from 'events';
import { UploadManager } from '../upload';
export interface Account {
    id: string;
    email: string;
    plan: 'FREE' | 'PRO';
    status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
    appsCount: number;
    maxApps: number;
    createdAt: string;
}
export interface App {
    id: string;
    name: string;
    description?: string;
    latestVersion: string;
    platforms: string[];
    totalVersions: number;
    totalDownloads: number;
    createdAt: string;
    updatedAt: string;
}
export interface UploadResult {
    success: boolean;
    message: string;
    jobId: string;
    status: string;
    estimatedTime: string;
}
export interface UploadOptions {
    appName: string;
    version: string;
    platform: string;
    filePath: string;
    releaseNotes?: string;
    bufferSize?: number;
    enableCompression?: boolean;
    onProgress?: (progress: UploadProgress) => void;
}
export interface UploadProgress {
    loaded: number;
    total: number;
    percentage: number;
    streamIndex?: number;
    totalStreams?: number;
    speed?: number;
    eta?: number;
}
export interface StreamUploadResult {
    streamIndex: number;
    success: boolean;
    error?: string;
}
export declare class DreamBeesAPI extends EventEmitter {
    private client;
    private apiKey;
    private baseURL;
    private uploadManager;
    constructor(apiKey: string, baseURL?: string);
    private setupUploadManagerEvents;
    private setupErrorHandling;
    getAccount(): Promise<Account>;
    getApps(): Promise<App[]>;
    getApp(appName: string): Promise<App>;
    uploadApp(options: UploadOptions): Promise<UploadResult>;
    getUploadManager(): UploadManager;
    pauseUpload(sessionId: string): Promise<void>;
    resumeUpload(sessionId: string): Promise<void>;
    cancelUpload(sessionId: string): Promise<void>;
    getUploadSessions(): import("../upload").UploadSession[];
    getUploadSession(sessionId: string): import("../upload").UploadSession | undefined;
    shutdown(): Promise<void>;
    deleteApp(appName: string): Promise<void>;
    getAppVersions(appName: string): Promise<any[]>;
    deleteVersion(appName: string, version: string): Promise<void>;
    getJobStatus(jobId: string): Promise<any>;
    getLatestVersion(appName: string, platform: string): Promise<any>;
    private getContentType;
}
//# sourceMappingURL=dreambees-api.d.ts.map