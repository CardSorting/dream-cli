"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateNextJsProject = validateNextJsProject;
const fs_extra_1 = __importDefault(require("fs-extra"));
const path_1 = __importDefault(require("path"));
async function validateNextJsProject(projectPath) {
    try {
        // Check if directory exists
        if (!await fs_extra_1.default.pathExists(projectPath)) {
            return {
                isValid: false,
                error: 'Project directory does not exist'
            };
        }
        // Check for package.json
        const packageJsonPath = path_1.default.join(projectPath, 'package.json');
        if (!await fs_extra_1.default.pathExists(packageJsonPath)) {
            return {
                isValid: false,
                error: 'No package.json found. This doesn\'t appear to be a Node.js project.'
            };
        }
        const packageJson = await fs_extra_1.default.readJson(packageJsonPath);
        // Check for Next.js dependency
        const dependencies = {
            ...packageJson.dependencies,
            ...packageJson.devDependencies
        };
        const hasNext = dependencies.next || dependencies['@next/next'];
        if (!hasNext) {
            return {
                isValid: false,
                error: 'Next.js dependency not found. Please ensure Next.js is installed.'
            };
        }
        // Check for next.config.js or next.config.mjs
        const nextConfigPath = path_1.default.join(projectPath, 'next.config.js');
        const nextConfigMjsPath = path_1.default.join(projectPath, 'next.config.mjs');
        const hasNextConfig = await fs_extra_1.default.pathExists(nextConfigPath) || await fs_extra_1.default.pathExists(nextConfigMjsPath);
        // Extract port from package.json scripts or default to 3000
        let port = 3000;
        if (packageJson.scripts?.dev) {
            const portMatch = packageJson.scripts.dev.match(/--port\s+(\d+)/);
            if (portMatch) {
                port = parseInt(portMatch[1], 10);
            }
        }
        return {
            isValid: true,
            packageName: packageJson.name,
            port,
            hasNextConfig
        };
    }
    catch (error) {
        return {
            isValid: false,
            error: `Failed to validate project: ${error instanceof Error ? error.message : error}`
        };
    }
}
//# sourceMappingURL=validate.js.map