import { EventEmitter } from 'events';
import { UploadSession, UploadResult, CoordinationConfig, UploadContext } from './types';
export declare class UploadCoordinator extends EventEmitter {
    private config;
    private activeUploads;
    constructor(config: CoordinationConfig);
    coordinateUpload(session: UploadSession, context: UploadContext): Promise<UploadResult>;
    private determineUploadStrategy;
    private executeSingleStreamUpload;
    private executeMultiStreamUpload;
    private startBackgroundTasks;
    private executeUploadWithBandwidthControl;
    private createBandwidthControlledClient;
    private calculateSpeed;
    private calculateETA;
    getActiveUploads(): any[];
    getUploadContext(uploadId: string): any;
}
//# sourceMappingURL=UploadCoordinator.d.ts.map