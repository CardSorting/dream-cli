import { Release } from './app-manager';
export interface UpdateCheck {
    hasUpdate: boolean;
    latestVersion?: string;
    downloadUrl?: string;
    releaseNotes?: string;
    publishedAt?: string;
    fileSize?: number;
    checksum?: string;
}
export interface ReleaseData {
    app: string;
    version: string;
    platforms: string[];
    github_release_url?: string;
    release_notes?: string;
}
export declare class ReleaseManager {
    private appsDirectory;
    private appManager;
    constructor(appsDirectory: string);
    checkForUpdate(appName: string, currentVersion: string, platform: string): Promise<UpdateCheck>;
    getLatestRelease(appName: string, platform?: string): Promise<Release | null>;
    createRelease(releaseData: ReleaseData): Promise<Release>;
    getDownloadUrl(appName: string, version: string, platform: string): Promise<string | null>;
    handleGitHubRelease(githubRelease: any): Promise<void>;
    calculateFileChecksum(filePath: string): Promise<string>;
    private isPlatformFile;
    private getPlatformFromFilename;
    private extractAppNameFromRelease;
}
//# sourceMappingURL=release-manager.d.ts.map