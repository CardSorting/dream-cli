"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startUpdateServer = startUpdateServer;
const path_1 = __importDefault(require("path"));
const fs_extra_1 = __importDefault(require("fs-extra"));
const chalk_1 = __importDefault(require("chalk"));
const server_1 = require("../update-server/server");
async function startUpdateServer(options) {
    const releasesDir = path_1.default.resolve(options.directory);
    // Ensure releases directory exists
    await fs_extra_1.default.ensureDir(releasesDir);
    const server = new server_1.UpdateServer({
        port: options.port,
        appsDirectory: releasesDir
    });
    await server.start();
    console.log(chalk_1.default.green(`🚀 Update server running on http://localhost:${options.port}`));
    console.log(chalk_1.default.blue(`📁 Serving apps from: ${releasesDir}`));
    console.log(chalk_1.default.gray(`🌐 Admin panel: http://localhost:${options.port}/admin`));
    console.log(chalk_1.default.gray('Press Ctrl+C to stop the server'));
    // Keep the process alive
    process.on('SIGINT', () => {
        console.log(chalk_1.default.yellow('\n👋 Shutting down update server...'));
        process.exit(0);
    });
    // Keep the process running
    await new Promise(() => { });
}
//# sourceMappingURL=update-server.js.map