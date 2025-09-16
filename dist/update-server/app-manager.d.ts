export interface App {
    name: string;
    description?: string;
    latestVersion: string;
    platforms: string[];
    releases: Release[];
    createdAt: string;
    updatedAt: string;
}
export interface Release {
    version: string;
    platform: string;
    downloadUrl: string;
    releaseNotes?: string;
    publishedAt: string;
    fileSize?: number;
    checksum?: string;
}
export declare class AppManager {
    private appsDirectory;
    constructor(appsDirectory: string);
    getAllApps(): Promise<App[]>;
    getApp(appName: string): Promise<App | null>;
    createApp(appName: string, description?: string): Promise<App>;
    updateAppMetadata(appName: string, updates: Partial<App>): Promise<void>;
    private getAppReleases;
    private getVersionReleases;
    private getPlatformFromFilename;
    private getLatestVersion;
    private getUniquePlatforms;
}
//# sourceMappingURL=app-manager.d.ts.map