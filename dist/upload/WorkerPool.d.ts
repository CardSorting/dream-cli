import { EventEmitter } from 'events';
import { WorkerInfo, WorkerTask } from './types';
export declare class WorkerPool extends EventEmitter {
    private workers;
    private availableWorkers;
    private taskQueue;
    private maxWorkers;
    private workerScript;
    constructor(maxWorkers?: number);
    private initializeWorkers;
    private createWorker;
    private handleWorkerMessage;
    private handleWorkerError;
    private handleWorkerExit;
    allocateWorkers(count: number): Promise<WorkerInfo[]>;
    releaseWorkers(workerIds: string[]): Promise<void>;
    executeTask(task: WorkerTask): Promise<any>;
    private processNextTask;
    getWorkerStats(): {
        total: number;
        available: number;
        busy: number;
        queueLength: number;
    };
    getWorkerInfo(workerId: string): WorkerInfo | undefined;
    getAllWorkers(): WorkerInfo[];
    shutdown(): Promise<void>;
}
//# sourceMappingURL=WorkerPool.d.ts.map