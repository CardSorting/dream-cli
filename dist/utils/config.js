"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getConfig = getConfig;
exports.saveConfig = saveConfig;
exports.clearConfig = clearConfig;
exports.getConfigPath = getConfigPath;
const fs_extra_1 = __importDefault(require("fs-extra"));
const path_1 = __importDefault(require("path"));
const os_1 = __importDefault(require("os"));
const CONFIG_DIR = path_1.default.join(os_1.default.homedir(), '.dream-cli');
const CONFIG_FILE = path_1.default.join(CONFIG_DIR, 'config.json');
async function getConfig() {
    try {
        let configData = {};
        if (await fs_extra_1.default.pathExists(CONFIG_FILE)) {
            configData = await fs_extra_1.default.readJson(CONFIG_FILE);
        }
        // Set defaults
        return {
            defaultReleasesDir: './releases',
            defaultServerPort: 3001,
            ...configData
        };
    }
    catch (error) {
        console.warn('Failed to read config file:', error);
    }
    return {
        defaultReleasesDir: './releases',
        defaultServerPort: 3001
    };
}
async function saveConfig(config) {
    try {
        await fs_extra_1.default.ensureDir(CONFIG_DIR);
        const existingConfig = await getConfig();
        const newConfig = { ...existingConfig, ...config };
        await fs_extra_1.default.writeJson(CONFIG_FILE, newConfig, { spaces: 2 });
    }
    catch (error) {
        throw new Error(`Failed to save config: ${error instanceof Error ? error.message : error}`);
    }
}
async function clearConfig() {
    try {
        if (await fs_extra_1.default.pathExists(CONFIG_FILE)) {
            await fs_extra_1.default.remove(CONFIG_FILE);
        }
    }
    catch (error) {
        throw new Error(`Failed to clear config: ${error instanceof Error ? error.message : error}`);
    }
}
function getConfigPath() {
    return CONFIG_FILE;
}
//# sourceMappingURL=config.js.map