"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReleaseManager = void 0;
const fs_extra_1 = __importDefault(require("fs-extra"));
const path_1 = __importDefault(require("path"));
const semver_1 = __importDefault(require("semver"));
const crypto_1 = __importDefault(require("crypto"));
const app_manager_1 = require("./app-manager");
class ReleaseManager {
    constructor(appsDirectory) {
        this.appsDirectory = appsDirectory;
        this.appManager = new app_manager_1.AppManager(appsDirectory);
    }
    async checkForUpdate(appName, currentVersion, platform) {
        try {
            const app = await this.appManager.getApp(appName);
            if (!app) {
                return { hasUpdate: false };
            }
            const latestRelease = await this.getLatestRelease(appName, platform);
            if (!latestRelease) {
                return { hasUpdate: false };
            }
            const hasUpdate = semver_1.default.gt(latestRelease.version, currentVersion);
            if (!hasUpdate) {
                return { hasUpdate: false };
            }
            return {
                hasUpdate: true,
                latestVersion: latestRelease.version,
                downloadUrl: latestRelease.downloadUrl,
                releaseNotes: latestRelease.releaseNotes,
                publishedAt: latestRelease.publishedAt,
                fileSize: latestRelease.fileSize,
                checksum: latestRelease.checksum
            };
        }
        catch (error) {
            console.error(`Failed to check for update for ${appName}:`, error);
            return { hasUpdate: false };
        }
    }
    async getLatestRelease(appName, platform) {
        try {
            const app = await this.appManager.getApp(appName);
            if (!app || app.releases.length === 0) {
                return null;
            }
            let releases = app.releases;
            if (platform) {
                releases = releases.filter(r => r.platform === platform);
            }
            if (releases.length === 0) {
                return null;
            }
            // Sort by version and return the latest
            releases.sort((a, b) => semver_1.default.compare(b.version, a.version));
            return releases[0];
        }
        catch (error) {
            console.error(`Failed to get latest release for ${appName}:`, error);
            return null;
        }
    }
    async createRelease(releaseData) {
        try {
            const { app: appName, version, platforms, release_notes } = releaseData;
            // Ensure app exists
            let app = await this.appManager.getApp(appName);
            if (!app) {
                app = await this.appManager.createApp(appName);
            }
            // Create release directory
            const appPath = path_1.default.join(this.appsDirectory, appName);
            const releasesPath = path_1.default.join(appPath, 'releases', version);
            await fs_extra_1.default.ensureDir(releasesPath);
            // Create release metadata
            const releaseMetadata = {
                version,
                platforms,
                releaseNotes: release_notes,
                publishedAt: new Date().toISOString(),
                githubReleaseUrl: releaseData.github_release_url
            };
            await fs_extra_1.default.writeJson(path_1.default.join(releasesPath, 'metadata.json'), releaseMetadata, { spaces: 2 });
            // Update app metadata
            await this.appManager.updateAppMetadata(appName, {
                latestVersion: version,
                updatedAt: new Date().toISOString()
            });
            return {
                version,
                platform: platforms[0] || 'unknown',
                downloadUrl: '',
                releaseNotes: release_notes,
                publishedAt: releaseMetadata.publishedAt
            };
        }
        catch (error) {
            console.error('Failed to create release:', error);
            throw error;
        }
    }
    async getDownloadUrl(appName, version, platform) {
        try {
            const appPath = path_1.default.join(this.appsDirectory, appName);
            const releasesPath = path_1.default.join(appPath, 'releases', version);
            if (!await fs_extra_1.default.pathExists(releasesPath)) {
                return null;
            }
            const entries = await fs_extra_1.default.readdir(releasesPath, { withFileTypes: true });
            for (const entry of entries) {
                if (entry.isFile() && this.isPlatformFile(entry.name, platform)) {
                    const filePath = path_1.default.join(releasesPath, entry.name);
                    return `/apps/${path_1.default.relative(this.appsDirectory, filePath)}`;
                }
            }
            return null;
        }
        catch (error) {
            console.error(`Failed to get download URL for ${appName} ${version}:`, error);
            return null;
        }
    }
    async handleGitHubRelease(githubRelease) {
        try {
            const { tag_name, name, body, assets } = githubRelease;
            // Extract app name from repository or release name
            const appName = this.extractAppNameFromRelease(githubRelease);
            const version = tag_name.replace(/^v/, ''); // Remove 'v' prefix if present
            const platforms = [];
            const releaseData = {
                app: appName,
                version,
                platforms,
                github_release_url: githubRelease.html_url,
                release_notes: body
            };
            // Process assets to determine platforms
            for (const asset of assets) {
                const platform = this.getPlatformFromFilename(asset.name);
                if (platform !== 'unknown' && !platforms.includes(platform)) {
                    platforms.push(platform);
                }
            }
            releaseData.platforms = platforms;
            // Create release record
            await this.createRelease(releaseData);
            console.log(`Processed GitHub release: ${appName} v${version}`);
        }
        catch (error) {
            console.error('Failed to handle GitHub release:', error);
        }
    }
    async calculateFileChecksum(filePath) {
        try {
            const fileBuffer = await fs_extra_1.default.readFile(filePath);
            return crypto_1.default.createHash('sha256').update(fileBuffer).digest('hex');
        }
        catch (error) {
            console.error(`Failed to calculate checksum for ${filePath}:`, error);
            return '';
        }
    }
    isPlatformFile(filename, platform) {
        const ext = path_1.default.extname(filename).toLowerCase();
        switch (platform) {
            case 'win':
                return ext === '.exe' || filename.includes('win');
            case 'mac':
                return ext === '.dmg' || filename.includes('mac');
            case 'linux':
                return ext === '.appimage' || ext === '.deb' || ext === '.rpm' || filename.includes('linux');
            default:
                return false;
        }
    }
    getPlatformFromFilename(filename) {
        const ext = path_1.default.extname(filename).toLowerCase();
        if (ext === '.exe' || filename.includes('win'))
            return 'win';
        if (ext === '.dmg' || filename.includes('mac'))
            return 'mac';
        if (ext === '.appimage' || ext === '.deb' || ext === '.rpm' || filename.includes('linux'))
            return 'linux';
        return 'unknown';
    }
    extractAppNameFromRelease(githubRelease) {
        // Try to extract from repository name
        if (githubRelease.repository && githubRelease.repository.name) {
            return githubRelease.repository.name;
        }
        // Try to extract from release name
        if (githubRelease.name) {
            return githubRelease.name.toLowerCase().replace(/[^a-z0-9-]/g, '-');
        }
        // Fallback to a default name
        return 'unknown-app';
    }
}
exports.ReleaseManager = ReleaseManager;
//# sourceMappingURL=release-manager.js.map