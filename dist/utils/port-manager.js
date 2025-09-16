"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PortManager = void 0;
const fs_extra_1 = __importDefault(require("fs-extra"));
const path_1 = __importDefault(require("path"));
const portfinder_1 = __importDefault(require("portfinder"));
class PortManager {
    constructor(projectPath) {
        this.projectPath = projectPath;
        this.portFile = path_1.default.join(projectPath, '.dreambees-port');
    }
    async setup() {
        // Create a port management utility
        const portManagerScript = `
const portfinder = require('portfinder');
const fs = require('fs');
const path = require('path');

class PortManager {
  constructor() {
    this.portFile = path.join(process.cwd(), '.dreambees-port');
  }

  async getAvailablePort(startPort = 3000) {
    try {
      const port = await portfinder.getPortPromise({ port: startPort });
      await this.savePort(port);
      return port;
    } catch (error) {
      console.error('Failed to find available port:', error);
      return startPort;
    }
  }

  async savePort(port) {
    try {
      await fs.promises.writeFile(this.portFile, port.toString());
    } catch (error) {
      console.error('Failed to save port:', error);
    }
  }

  async getSavedPort() {
    try {
      if (await fs.promises.access(this.portFile).then(() => true).catch(() => false)) {
        const port = await fs.promises.readFile(this.portFile, 'utf8');
        return parseInt(port.trim(), 10);
      }
    } catch (error) {
      console.error('Failed to read saved port:', error);
    }
    return null;
  }

  async cleanup() {
    try {
      if (await fs.promises.access(this.portFile).then(() => true).catch(() => false)) {
        await fs.promises.unlink(this.portFile);
      }
    } catch (error) {
      console.error('Failed to cleanup port file:', error);
    }
  }
}

module.exports = PortManager;
`;
        await fs_extra_1.default.writeFile(path_1.default.join(this.projectPath, 'scripts', 'port-manager.js'), portManagerScript);
        // Ensure scripts directory exists
        await fs_extra_1.default.ensureDir(path_1.default.join(this.projectPath, 'scripts'));
    }
    async getAvailablePort(startPort = 3000) {
        try {
            const port = await portfinder_1.default.getPortPromise({ port: startPort });
            await this.savePort(port);
            return port;
        }
        catch (error) {
            console.error('Failed to find available port:', error);
            return startPort;
        }
    }
    async savePort(port) {
        try {
            await fs_extra_1.default.writeFile(this.portFile, port.toString());
        }
        catch (error) {
            console.error('Failed to save port:', error);
        }
    }
    async getSavedPort() {
        try {
            if (await fs_extra_1.default.pathExists(this.portFile)) {
                const port = await fs_extra_1.default.readFile(this.portFile, 'utf8');
                return parseInt(port.trim(), 10);
            }
        }
        catch (error) {
            console.error('Failed to read saved port:', error);
        }
        return null;
    }
    async cleanup() {
        try {
            if (await fs_extra_1.default.pathExists(this.portFile)) {
                await fs_extra_1.default.unlink(this.portFile);
            }
        }
        catch (error) {
            console.error('Failed to cleanup port file:', error);
        }
    }
}
exports.PortManager = PortManager;
//# sourceMappingURL=port-manager.js.map