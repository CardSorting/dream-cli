"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.publishCommand = publishCommand;
const chalk_1 = __importDefault(require("chalk"));
const ora_1 = __importDefault(require("ora"));
const fs_extra_1 = __importDefault(require("fs-extra"));
const path_1 = __importDefault(require("path"));
const inquirer_1 = __importDefault(require("inquirer"));
const dreambees_api_1 = require("../api/dreambees-api");
const config_1 = require("../utils/config");
async function publishCommand(options) {
    const spinner = (0, ora_1.default)('Preparing to publish your app...').start();
    try {
        // Get API key
        let apiKey = options.apiKey;
        if (!apiKey) {
            const config = await (0, config_1.getConfig)();
            apiKey = config.apiKey;
            if (!apiKey) {
                spinner.stop();
                console.log(chalk_1.default.yellow('🔑 You need to login first. Run: dreambees-desktop login'));
                return;
            }
        }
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
        // Initialize API client
        const config = await (0, config_1.getConfig)();
        const api = new dreambees_api_1.DreamBeesAPI(apiKey, config.apiUrl);
        // Upload file
        spinner.text = 'Uploading app to DreamBees cloud...';
        const fileStats = await fs_extra_1.default.stat(filePath);
        const fileSize = fileStats.size;
        console.log(chalk_1.default.blue(`\n📦 Publishing ${appName} v${version} (${platform})`));
        console.log(chalk_1.default.gray(`   File: ${path_1.default.basename(filePath)}`));
        console.log(chalk_1.default.gray(`   Size: ${(fileSize / 1024 / 1024).toFixed(2)} MB`));
        const uploadResult = await api.uploadApp({
            appName: appName,
            version: version,
            platform: platform,
            filePath: filePath,
            releaseNotes,
            enableCompression: true,
            onProgress: (progress) => {
                // Streaming upload progress with speed and ETA
                spinner.text = `Uploading... ${progress.percentage}%`;
                if (progress.speed && progress.eta) {
                    const speedMB = (progress.speed / 1024 / 1024).toFixed(1);
                    const etaSeconds = Math.round(progress.eta);
                    spinner.text += ` - ${speedMB}MB/s, ETA: ${etaSeconds}s`;
                }
            }
        });
        spinner.succeed(chalk_1.default.green('Upload queued successfully!'));
        console.log(chalk_1.default.blue('\n📤 Upload Status:'));
        console.log(chalk_1.default.gray(`   Status: ${uploadResult.status}`));
        console.log(chalk_1.default.gray(`   Job ID: ${uploadResult.jobId}`));
        console.log(chalk_1.default.gray(`   ${uploadResult.estimatedTime}`));
        // Poll for job completion
        spinner.start('Waiting for upload to complete...');
        let jobStatus = await api.getJobStatus(uploadResult.jobId);
        let attempts = 0;
        const maxAttempts = 60; // 5 minutes max wait
        while (jobStatus.status === 'waiting' || jobStatus.status === 'active') {
            if (attempts >= maxAttempts) {
                spinner.fail(chalk_1.default.yellow('Upload is taking longer than expected. Check status later.'));
                console.log(chalk_1.default.gray(`   Job ID: ${uploadResult.jobId}`));
                return;
            }
            await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds
            jobStatus = await api.getJobStatus(uploadResult.jobId);
            attempts++;
        }
        if (jobStatus.status === 'completed') {
            spinner.succeed(chalk_1.default.green('Successfully published your app!'));
            console.log(chalk_1.default.blue('\n🎉 Your app is now live!'));
            console.log(chalk_1.default.gray(`   App: ${appName}`));
            console.log(chalk_1.default.gray(`   Version: ${version}`));
            console.log(chalk_1.default.gray(`   Platform: ${platform}`));
            console.log(chalk_1.default.blue('\n🔄 Update checking:'));
            console.log(chalk_1.default.gray(`   Your desktop app will check: ${api['baseURL']}/check-update/${appName}/latest`));
        }
        else if (jobStatus.status === 'failed') {
            spinner.fail(chalk_1.default.red('Upload failed'));
            console.log(chalk_1.default.red(`   Error: ${jobStatus.error || 'Unknown error'}`));
            throw new Error('Upload failed');
        }
        if (releaseNotes) {
            console.log(chalk_1.default.blue('\n📝 Release notes:'));
            console.log(chalk_1.default.gray(`   ${releaseNotes}`));
        }
    }
    catch (error) {
        spinner.fail(chalk_1.default.red('Publishing failed'));
        if (error instanceof Error) {
            if (error.message.includes('401') || error.message.includes('unauthorized')) {
                console.log(chalk_1.default.yellow('\n🔑 Authentication failed. Please check your API key.'));
                console.log(chalk_1.default.gray('   Run: dreambees-desktop login'));
            }
            else if (error.message.includes('subscription')) {
                console.log(chalk_1.default.yellow('\n💳 Subscription required. Please upgrade to publish apps.'));
                console.log(chalk_1.default.gray('   Visit: https://dreambees.com/pricing'));
            }
            else {
                console.error(chalk_1.default.red('\nError:'), error.message);
            }
        }
        else {
            console.error(chalk_1.default.red('\nError:'), error);
        }
        throw error;
    }
}
//# sourceMappingURL=publish.js.map