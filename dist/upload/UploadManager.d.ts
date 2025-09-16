import { EventEmitter } from 'events';
import { UploadOptions } from '../api/dreambees-api';
import { UploadResult, UploadSession, UploadManagerConfig } from './types';
export declare class UploadManager extends EventEmitter {
    private sessions;
    private streamManager;
    private workerPool;
    private uploadCoordinator;
    private bandwidthManager;
    private retryManager;
    private config;
    constructor(config?: Partial<UploadManagerConfig>);
    private setupEventHandlers;
    uploadFile(options: UploadOptions): Promise<UploadResult>;
    private executeUpload;
    private retryUpload;
    private updateSessionProgress;
    private handleStreamError;
    private handleWorkerComplete;
    private handleWorkerError;
    private waitForSlot;
    private cleanupSession;
    private getActiveSessions;
    private generateSessionId;
    getSessions(): UploadSession[];
    getSession(sessionId: string): UploadSession | undefined;
    pauseSession(sessionId: string): Promise<void>;
    resumeSession(sessionId: string): Promise<void>;
    cancelSession(sessionId: string): Promise<void>;
    shutdown(): Promise<void>;
}
//# sourceMappingURL=UploadManager.d.ts.map