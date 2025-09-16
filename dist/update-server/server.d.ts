export interface UpdateServerConfig {
    port: number;
    appsDirectory: string;
}
export declare class UpdateServer {
    private app;
    private config;
    private appManager;
    private releaseManager;
    constructor(config: UpdateServerConfig);
    private setupMiddleware;
    private setupRoutes;
    start(): Promise<void>;
}
//# sourceMappingURL=server.d.ts.map