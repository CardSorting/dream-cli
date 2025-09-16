export interface Config {
    defaultAppName?: string;
    defaultPlatform?: string;
    defaultReleasesDir?: string;
    defaultServerPort?: number;
}
export declare function getConfig(): Promise<Config>;
export declare function saveConfig(config: Partial<Config>): Promise<void>;
export declare function clearConfig(): Promise<void>;
export declare function getConfigPath(): string;
//# sourceMappingURL=config.d.ts.map