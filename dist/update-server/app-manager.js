"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppManager = void 0;
const fs_extra_1 = __importDefault(require("fs-extra"));
const path_1 = __importDefault(require("path"));
const semver_1 = __importDefault(require("semver"));
class AppManager {
    constructor(appsDirectory) {
        this.appsDirectory = appsDirectory;
    }
    async getAllApps() {
        try {
            const apps = [];
            const entries = await fs_extra_1.default.readdir(this.appsDirectory, { withFileTypes: true });
            for (const entry of entries) {
                if (entry.isDirectory()) {
                    const appPath = path_1.default.join(this.appsDirectory, entry.name);
                    const app = await this.getApp(entry.name);
                    if (app) {
                        apps.push(app);
                    }
                }
            }
            return apps;
        }
        catch (error) {
            console.error('Failed to get all apps:', error);
            return [];
        }
    }
    async getApp(appName) {
        try {
            const appPath = path_1.default.join(this.appsDirectory, appName);
            if (!await fs_extra_1.default.pathExists(appPath)) {
                return null;
            }
            const metadataPath = path_1.default.join(appPath, 'metadata.json');
            let metadata = {};
            if (await fs_extra_1.default.pathExists(metadataPath)) {
                metadata = await fs_extra_1.default.readJson(metadataPath);
            }
            const releases = await this.getAppReleases(appName);
            const latestVersion = this.getLatestVersion(releases);
            return {
                name: appName,
                description: metadata.description,
                latestVersion,
                platforms: this.getUniquePlatforms(releases),
                releases,
                createdAt: metadata.createdAt || new Date().toISOString(),
                updatedAt: metadata.updatedAt || new Date().toISOString()
            };
        }
        catch (error) {
            console.error(`Failed to get app ${appName}:`, error);
            return null;
        }
    }
    async createApp(appName, description) {
        const appPath = path_1.default.join(this.appsDirectory, appName);
        await fs_extra_1.default.ensureDir(appPath);
        const metadata = {
            description,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        await fs_extra_1.default.writeJson(path_1.default.join(appPath, 'metadata.json'), metadata, { spaces: 2 });
        return {
            name: appName,
            description,
            latestVersion: '0.0.0',
            platforms: [],
            releases: [],
            createdAt: metadata.createdAt,
            updatedAt: metadata.updatedAt
        };
    }
    async updateAppMetadata(appName, updates) {
        const appPath = path_1.default.join(this.appsDirectory, appName);
        const metadataPath = path_1.default.join(appPath, 'metadata.json');
        let metadata = {};
        if (await fs_extra_1.default.pathExists(metadataPath)) {
            metadata = await fs_extra_1.default.readJson(metadataPath);
        }
        metadata = {
            ...metadata,
            ...updates,
            updatedAt: new Date().toISOString()
        };
        await fs_extra_1.default.writeJson(metadataPath, metadata, { spaces: 2 });
    }
    async getAppReleases(appName) {
        try {
            const appPath = path_1.default.join(this.appsDirectory, appName);
            const releasesPath = path_1.default.join(appPath, 'releases');
            if (!await fs_extra_1.default.pathExists(releasesPath)) {
                return [];
            }
            const releases = [];
            const entries = await fs_extra_1.default.readdir(releasesPath, { withFileTypes: true });
            for (const entry of entries) {
                if (entry.isDirectory()) {
                    const versionPath = path_1.default.join(releasesPath, entry.name);
                    const versionReleases = await this.getVersionReleases(versionPath, entry.name);
                    releases.push(...versionReleases);
                }
            }
            return releases.sort((a, b) => semver_1.default.compare(b.version, a.version));
        }
        catch (error) {
            console.error(`Failed to get releases for ${appName}:`, error);
            return [];
        }
    }
    async getVersionReleases(versionPath, version) {
        try {
            const releases = [];
            const entries = await fs_extra_1.default.readdir(versionPath, { withFileTypes: true });
            for (const entry of entries) {
                if (entry.isFile()) {
                    const filePath = path_1.default.join(versionPath, entry.name);
                    const stats = await fs_extra_1.default.stat(filePath);
                    const platform = this.getPlatformFromFilename(entry.name);
                    releases.push({
                        version,
                        platform,
                        downloadUrl: `/apps/${path_1.default.basename(this.appsDirectory)}/${path_1.default.relative(this.appsDirectory, filePath)}`,
                        publishedAt: stats.birthtime.toISOString(),
                        fileSize: stats.size
                    });
                }
            }
            return releases;
        }
        catch (error) {
            console.error(`Failed to get version releases for ${version}:`, error);
            return [];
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
    getLatestVersion(releases) {
        if (releases.length === 0)
            return '0.0.0';
        const versions = releases.map(r => r.version).filter(v => semver_1.default.valid(v));
        if (versions.length === 0)
            return '0.0.0';
        return semver_1.default.maxSatisfying(versions, '*') || '0.0.0';
    }
    getUniquePlatforms(releases) {
        const platforms = new Set(releases.map(r => r.platform));
        return Array.from(platforms).filter(p => p !== 'unknown');
    }
}
exports.AppManager = AppManager;
//# sourceMappingURL=app-manager.js.map