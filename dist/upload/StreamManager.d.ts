import { EventEmitter } from 'events';
import { Transform } from 'stream';
import { StreamConfig, StreamSession } from './types';
export declare class StreamManager extends EventEmitter {
    private sessions;
    private globalConfig;
    constructor(config: StreamConfig);
    initializeSession(sessionId: string, filePath: string, config: StreamConfig): Promise<void>;
    createFileStream(sessionId: string, startByte?: number, endByte?: number): Transform;
    pauseSession(sessionId: string): Promise<void>;
    resumeSession(sessionId: string): Promise<void>;
    cleanupSession(sessionId: string): Promise<void>;
    getSession(sessionId: string): StreamSession | undefined;
    getAllSessions(): StreamSession[];
    getSessionStats(sessionId: string): {
        totalSize: number;
        processedSize: number;
        percentage: number;
        speed: number;
        eta: number;
    } | null;
    shutdown(): Promise<void>;
}
//# sourceMappingURL=StreamManager.d.ts.map