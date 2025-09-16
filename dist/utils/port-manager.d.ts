export declare class PortManager {
    private projectPath;
    private portFile;
    constructor(projectPath: string);
    setup(): Promise<void>;
    getAvailablePort(startPort?: number): Promise<number>;
    private savePort;
    getSavedPort(): Promise<number | null>;
    cleanup(): Promise<void>;
}
//# sourceMappingURL=port-manager.d.ts.map