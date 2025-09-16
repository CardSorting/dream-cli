"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.releaseCommand = releaseCommand;
const chalk_1 = __importDefault(require("chalk"));
const ora_1 = __importDefault(require("ora"));
const fs_extra_1 = __importDefault(require("fs-extra"));
const path_1 = __importDefault(require("path"));
const inquirer_1 = __importDefault(require("inquirer"));
const release_manager_1 = require("../update-server/release-manager");
async function releaseCommand(options) {
    const spinner = (0, ora_1.default)('Preparing to add release...').start();
    try {
        const releasesDir = path_1.default.resolve(options.directory || './releases');
        // Ensure releases directory exists
        await fs_extra_1.default.ensureDir(releasesDir);
        // Get file path
        let filePath = options.file;
        if (!filePath) {
            spinner.stop();
            const answers = await inquirer_1.default.prompt([
                {
                    type: 'input',
                    name: 'filePath',
                    message: 'Path to your built app file (.exe, .dmg, .deb):',
                    validate: (input) => {
                        if (!input.trim()) {
                            return 'File path is required';
                        }
                        if (!fs_extra_1.default.existsSync(input)) {
                            return 'File does not exist';
                        }
                        return true;
                    }
                }
            ]);
            filePath = answers.filePath;
            spinner.start();
        }
        // Validate file exists
        if (!filePath || !await fs_extra_1.default.pathExists(filePath)) {
            throw new Error(`File not found: ${filePath}`);
        }
        // Get app name
        let appName = options.name;
        if (!appName) {
            spinner.stop();
            const answers = await inquirer_1.default.prompt([
                {
                    type: 'input',
                    name: 'appName',
                    message: 'App name:',
                    default: path_1.default.basename(filePath, path_1.default.extname(filePath)),
                    validate: (input) => {
                        if (!input.trim()) {
                            return 'App name is required';
                        }
                        if (!/^[a-zA-Z0-9-_]+$/.test(input)) {
                            return 'App name can only contain letters, numbers, hyphens, and underscores';
                        }
                        return true;
                    }
                }
            ]);
            appName = answers.appName;
            spinner.start();
        }
        // Get version
        let version = options.version;
        if (!version) {
            spinner.stop();
            const answers = await inquirer_1.default.prompt([
                {
                    type: 'input',
                    name: 'version',
                    message: 'Version:',
                    default: '1.0.0',
                    validate: (input) => {
                        if (!input.trim()) {
                            return 'Version is required';
                        }
                        return true;
                    }
                }
            ]);
            version = answers.version;
            spinner.start();
        }
        // Detect platform from file extension
        let platform = options.platform;
        if (!platform) {
            const ext = path_1.default.extname(filePath).toLowerCase();
            if (ext === '.exe')
                platform = 'win';
            else if (ext === '.dmg')
                platform = 'mac';
            else if (ext === '.deb' || ext === '.appimage')
                platform = 'linux';
            else {
                spinner.stop();
                const answers = await inquirer_1.default.prompt([
                    {
                        type: 'list',
                        name: 'platform',
                        message: 'Platform:',
                        choices: ['win', 'mac', 'linux']
                    }
                ]);
                platform = answers.platform;
                spinner.start();
            }
        }
        // Get release notes
        let releaseNotes = options.notes;
        if (!releaseNotes) {
            spinner.stop();
            const answers = await inquirer_1.default.prompt([
                {
                    type: 'input',
                    name: 'releaseNotes',
                    message: 'Release notes (optional):',
                }
            ]);
            releaseNotes = answers.releaseNotes;
            spinner.start();
        }
        // Initialize release manager
        const releaseManager = new release_manager_1.ReleaseManager(releasesDir);
        // Add release
        spinner.text = 'Adding release to local server...';
        const fileStats = await fs_extra_1.default.stat(filePath);
        const fileSize = fileStats.size;
        console.log(chalk_1.default.blue(`\n📦 Adding ${appName} v${version} (${platform})`));
        console.log(chalk_1.default.gray(`   File: ${path_1.default.basename(filePath)}`));
        console.log(chalk_1.default.gray(`   Size: ${(fileSize / 1024 / 1024).toFixed(2)} MB`));
        // Create app directory and copy file
        const appPath = path_1.default.join(releasesDir, appName);
        const versionPath = path_1.default.join(appPath, 'releases', version);
        await fs_extra_1.default.ensureDir(versionPath);
        const fileName = path_1.default.basename(filePath);
        const targetFilePath = path_1.default.join(versionPath, fileName);
        await fs_extra_1.default.copy(filePath, targetFilePath);
        // Create release metadata
        const release = await releaseManager.createRelease({
            app: appName,
            version: version,
            platforms: [platform],
            release_notes: releaseNotes || ''
        });
        spinner.succeed(chalk_1.default.green('Release added successfully!'));
        console.log(chalk_1.default.blue('\n🎉 Release Information:'));
        console.log(chalk_1.default.gray(`   App: ${appName}`));
        console.log(chalk_1.default.gray(`   Version: ${version}`));
        console.log(chalk_1.default.gray(`   Platform: ${platform}`));
        console.log(chalk_1.default.gray(`   File: ${fileName}`));
        if (releaseNotes) {
            console.log(chalk_1.default.blue('\n📝 Release notes:'));
            console.log(chalk_1.default.gray(`   ${releaseNotes}`));
        }
        console.log(chalk_1.default.blue('\n🔄 Update checking:'));
        console.log(chalk_1.default.gray(`   Your desktop app will check: http://localhost:3001/api/apps/${appName}/latest?platform=${platform}`));
        console.log(chalk_1.default.gray(`   Start server with: dream-cli server --directory ${releasesDir}`));
    }
    catch (error) {
        spinner.fail(chalk_1.default.red('Failed to add release'));
        if (error instanceof Error) {
            console.error(chalk_1.default.red('\nError:'), error.message);
        }
        else {
            console.error(chalk_1.default.red('\nError:'), error);
        }
        throw error;
    }
}
//# sourceMappingURL=release.js.map