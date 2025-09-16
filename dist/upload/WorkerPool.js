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
exports.WorkerPool = void 0;
const events_1 = require("events");
const worker_threads_1 = require("worker_threads");
const path = __importStar(require("path"));
const os = __importStar(require("os"));
class WorkerPool extends events_1.EventEmitter {
    constructor(maxWorkers = os.cpus().length) {
        super();
        this.workers = new Map();
        this.availableWorkers = new Set();
        this.taskQueue = [];
        this.maxWorkers = maxWorkers;
        this.workerScript = path.join(__dirname, 'workers', 'upload-worker.js');
        this.initializeWorkers();
    }
    async initializeWorkers() {
        for (let i = 0; i < this.maxWorkers; i++) {
            await this.createWorker();
        }
    }
    async createWorker() {
        const workerId = `worker_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        try {
            const worker = new worker_threads_1.Worker(this.workerScript, {
                workerData: { workerId }
            });
            const workerInfo = {
                id: workerId,
                worker,
                isBusy: false,
                lastActivity: Date.now()
            };
            // Set up worker event handlers
            worker.on('message', (result) => {
                this.handleWorkerMessage(workerId, result);
            });
            worker.on('error', (error) => {
                this.handleWorkerError(workerId, error);
            });
            worker.on('exit', (code) => {
                this.handleWorkerExit(workerId, code);
            });
            this.workers.set(workerId, workerInfo);
            this.availableWorkers.add(workerId);
            this.emit('workerCreated', workerId);
            return workerId;
        }
        catch (error) {
            this.emit('workerError', workerId, error);
            throw error;
        }
    }
    handleWorkerMessage(workerId, result) {
        const workerInfo = this.workers.get(workerId);
        if (!workerInfo)
            return;
        workerInfo.isBusy = false;
        workerInfo.currentTask = undefined;
        workerInfo.lastActivity = Date.now();
        this.availableWorkers.add(workerId);
        this.emit('workerComplete', workerId, result);
        // Process next task in queue
        this.processNextTask();
    }
    handleWorkerError(workerId, error) {
        const workerInfo = this.workers.get(workerId);
        if (workerInfo) {
            workerInfo.isBusy = false;
            workerInfo.currentTask = undefined;
            this.availableWorkers.add(workerId);
        }
        this.emit('workerError', workerId, error);
        this.processNextTask();
    }
    handleWorkerExit(workerId, code) {
        const workerInfo = this.workers.get(workerId);
        if (workerInfo) {
            this.workers.delete(workerId);
            this.availableWorkers.delete(workerId);
            // Recreate worker if it exited unexpectedly
            if (code !== 0) {
                this.createWorker().catch(error => {
                    this.emit('workerError', workerId, error);
                });
            }
        }
        this.emit('workerExit', workerId, code);
    }
    async allocateWorkers(count) {
        const allocated = [];
        const needed = Math.min(count, this.availableWorkers.size);
        for (let i = 0; i < needed; i++) {
            const workerId = this.availableWorkers.values().next().value;
            if (workerId) {
                const workerInfo = this.workers.get(workerId);
                if (workerInfo) {
                    workerInfo.isBusy = true;
                    this.availableWorkers.delete(workerId);
                    allocated.push(workerInfo);
                }
            }
        }
        return allocated;
    }
    async releaseWorkers(workerIds) {
        for (const workerId of workerIds) {
            const workerInfo = this.workers.get(workerId);
            if (workerInfo) {
                workerInfo.isBusy = false;
                workerInfo.currentTask = undefined;
                this.availableWorkers.add(workerId);
            }
        }
    }
    async executeTask(task) {
        return new Promise((resolve, reject) => {
            const enhancedTask = {
                ...task,
                resolve,
                reject
            };
            this.taskQueue.push(enhancedTask);
            this.taskQueue.sort((a, b) => b.priority - a.priority); // Higher priority first
            this.processNextTask();
        });
    }
    processNextTask() {
        if (this.taskQueue.length === 0 || this.availableWorkers.size === 0) {
            return;
        }
        const task = this.taskQueue.shift();
        if (!task)
            return;
        const workerId = this.availableWorkers.values().next().value;
        if (!workerId) {
            this.taskQueue.unshift(task);
            return;
        }
        const workerInfo = this.workers.get(workerId);
        if (!workerInfo) {
            this.taskQueue.unshift(task);
            return;
        }
        workerInfo.isBusy = true;
        workerInfo.currentTask = task.id;
        workerInfo.startTime = Date.now();
        this.availableWorkers.delete(workerId);
        // Send task to worker
        workerInfo.worker.postMessage({
            type: 'execute',
            task: {
                id: task.id,
                type: task.type,
                data: task.data,
                sessionId: task.sessionId
            }
        });
        // Set up task completion handler
        const handleTaskComplete = (result) => {
            if (result.taskId === task.id) {
                workerInfo.worker.off('message', handleTaskComplete);
                task.resolve?.(result.data);
            }
        };
        const handleTaskError = (error) => {
            if (error.taskId === task.id) {
                workerInfo.worker.off('error', handleTaskError);
                task.reject?.(error);
            }
        };
        workerInfo.worker.on('message', handleTaskComplete);
        workerInfo.worker.on('error', handleTaskError);
    }
    getWorkerStats() {
        return {
            total: this.workers.size,
            available: this.availableWorkers.size,
            busy: this.workers.size - this.availableWorkers.size,
            queueLength: this.taskQueue.length
        };
    }
    getWorkerInfo(workerId) {
        return this.workers.get(workerId);
    }
    getAllWorkers() {
        return Array.from(this.workers.values());
    }
    async shutdown() {
        // Cancel all pending tasks
        this.taskQueue.forEach(task => {
            task.reject?.(new Error('Worker pool shutting down'));
        });
        this.taskQueue = [];
        // Terminate all workers
        const terminationPromises = Array.from(this.workers.values()).map(workerInfo => {
            return new Promise((resolve) => {
                workerInfo.worker.terminate().then(() => {
                    resolve();
                }).catch(() => {
                    resolve(); // Ignore termination errors
                });
            });
        });
        await Promise.all(terminationPromises);
        this.workers.clear();
        this.availableWorkers.clear();
    }
}
exports.WorkerPool = WorkerPool;
//# sourceMappingURL=WorkerPool.js.map