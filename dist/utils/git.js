"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.setupGitIntegration = setupGitIntegration;
const fs_extra_1 = __importDefault(require("fs-extra"));
const path_1 = __importDefault(require("path"));
const execa_1 = __importDefault(require("execa"));
async function setupGitIntegration(projectPath) {
    try {
        // Check if git is initialized
        const gitDir = path_1.default.join(projectPath, '.git');
        if (!await fs_extra_1.default.pathExists(gitDir)) {
            console.log('Initializing git repository...');
            await (0, execa_1.default)('git', ['init'], { cwd: projectPath });
        }
        // Create .gitignore entries for electron files
        const gitignorePath = path_1.default.join(projectPath, '.gitignore');
        let gitignoreContent = '';
        if (await fs_extra_1.default.pathExists(gitignorePath)) {
            gitignoreContent = await fs_extra_1.default.readFile(gitignorePath, 'utf8');
        }
        const electronIgnores = [
            '',
            '# DreamBees-Desk',
            'electron/node_modules/',
            'electron/dist-electron/',
            '.dreambees-port',
            'scripts/port-manager.js'
        ];
        const newIgnores = electronIgnores.filter(ignore => !gitignoreContent.includes(ignore.replace('# ', '')));
        if (newIgnores.length > 0) {
            await fs_extra_1.default.writeFile(gitignorePath, gitignoreContent + newIgnores.join('\n'));
        }
        // Create initial commit if no commits exist
        try {
            await (0, execa_1.default)('git', ['rev-parse', '--verify', 'HEAD'], { cwd: projectPath });
        }
        catch {
            // No commits exist, create initial commit
            await (0, execa_1.default)('git', ['add', '.'], { cwd: projectPath });
            await (0, execa_1.default)('git', ['commit', '-m', 'Initial commit with DreamBees-Desk integration'], { cwd: projectPath });
        }
    }
    catch (error) {
        console.warn('Git integration setup failed:', error);
        // Don't throw error as git setup is optional
    }
}
//# sourceMappingURL=git.js.map