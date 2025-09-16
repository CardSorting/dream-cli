"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UpdateServer = void 0;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const fs_extra_1 = __importDefault(require("fs-extra"));
const app_manager_1 = require("./app-manager");
const release_manager_1 = require("./release-manager");
class UpdateServer {
    constructor(config) {
        this.config = config;
        this.app = (0, express_1.default)();
        this.appManager = new app_manager_1.AppManager(config.appsDirectory);
        this.releaseManager = new release_manager_1.ReleaseManager(config.appsDirectory);
        this.setupMiddleware();
        this.setupRoutes();
    }
    setupMiddleware() {
        this.app.use((0, cors_1.default)());
        this.app.use(express_1.default.json({ limit: '50mb' }));
        this.app.use(express_1.default.urlencoded({ extended: true }));
        // Serve static files
        this.app.use('/apps', express_1.default.static(this.config.appsDirectory));
    }
    setupRoutes() {
        // Health check
        this.app.get('/health', (req, res) => {
            res.json({ status: 'ok', timestamp: new Date().toISOString() });
        });
        // Get all apps
        this.app.get('/api/apps', async (req, res) => {
            try {
                const apps = await this.appManager.getAllApps();
                res.json(apps);
            }
            catch (error) {
                res.status(500).json({ error: 'Failed to get apps' });
            }
        });
        // Get app info
        this.app.get('/api/apps/:appName', async (req, res) => {
            try {
                const { appName } = req.params;
                const app = await this.appManager.getApp(appName);
                if (!app) {
                    return res.status(404).json({ error: 'App not found' });
                }
                res.json(app);
            }
            catch (error) {
                res.status(500).json({ error: 'Failed to get app' });
            }
        });
        // Check for updates
        this.app.get('/api/apps/:appName/updates/:currentVersion', async (req, res) => {
            try {
                const { appName, currentVersion } = req.params;
                const { platform } = req.query;
                const update = await this.releaseManager.checkForUpdate(appName, currentVersion, platform);
                res.json(update);
            }
            catch (error) {
                res.status(500).json({ error: 'Failed to check for updates' });
            }
        });
        // Get latest release info
        this.app.get('/api/apps/:appName/latest', async (req, res) => {
            try {
                const { appName } = req.params;
                const { platform } = req.query;
                const release = await this.releaseManager.getLatestRelease(appName, platform);
                if (!release) {
                    return res.status(404).json({ error: 'No releases found' });
                }
                res.json(release);
            }
            catch (error) {
                res.status(500).json({ error: 'Failed to get latest release' });
            }
        });
        // Upload new release
        this.app.post('/api/releases', async (req, res) => {
            try {
                const releaseData = req.body;
                const release = await this.releaseManager.createRelease(releaseData);
                res.json(release);
            }
            catch (error) {
                res.status(500).json({ error: 'Failed to create release' });
            }
        });
        // Get release download URL
        this.app.get('/api/apps/:appName/releases/:version/download', async (req, res) => {
            try {
                const { appName, version } = req.params;
                const { platform } = req.query;
                const downloadUrl = await this.releaseManager.getDownloadUrl(appName, version, platform);
                if (!downloadUrl) {
                    return res.status(404).json({ error: 'Release not found' });
                }
                res.json({ downloadUrl });
            }
            catch (error) {
                res.status(500).json({ error: 'Failed to get download URL' });
            }
        });
        // Webhook for GitHub releases
        this.app.post('/webhook/github', async (req, res) => {
            try {
                const { action, release } = req.body;
                if (action === 'published' && release) {
                    await this.releaseManager.handleGitHubRelease(release);
                }
                res.json({ status: 'ok' });
            }
            catch (error) {
                res.status(500).json({ error: 'Failed to process webhook' });
            }
        });
        // Admin routes
        this.app.get('/admin', (req, res) => {
            res.send(`
        <html>
          <head><title>DreamBees-Desk Update Server</title></head>
          <body>
            <h1>DreamBees-Desk Update Server</h1>
            <p>Server is running on port ${this.config.port}</p>
            <h2>Available Apps:</h2>
            <div id="apps"></div>
            <script>
              fetch('/api/apps')
                .then(r => r.json())
                .then(apps => {
                  const div = document.getElementById('apps');
                  apps.forEach(app => {
                    const p = document.createElement('p');
                    p.innerHTML = \`<strong>\${app.name}</strong> - \${app.latestVersion}\`;
                    div.appendChild(p);
                  });
                });
            </script>
          </body>
        </html>
      `);
        });
    }
    async start() {
        // Ensure apps directory exists
        await fs_extra_1.default.ensureDir(this.config.appsDirectory);
        return new Promise((resolve) => {
            this.app.listen(this.config.port, () => {
                resolve();
            });
        });
    }
}
exports.UpdateServer = UpdateServer;
//# sourceMappingURL=server.js.map