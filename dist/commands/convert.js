"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.convertCommand = convertCommand;
const chalk_1 = __importDefault(require("chalk"));
const ora_1 = __importDefault(require("ora"));
const path_1 = __importDefault(require("path"));
const inquirer_1 = __importDefault(require("inquirer"));
const validate_1 = require("../utils/validate");
const electron_1 = require("../generators/electron");
const github_action_1 = require("../generators/github-action");
const git_1 = require("../utils/git");
const port_manager_1 = require("../utils/port-manager");
async function convertCommand(options) {
    const spinner = (0, ora_1.default)('Initializing DreamBees-Desk conversion...').start();
    try {
        // Validate Next.js project
        spinner.text = 'Validating Next.js project...';
        const projectPath = path_1.default.resolve(options.path);
        const projectInfo = await (0, validate_1.validateNextJsProject)(projectPath);
        if (!projectInfo.isValid) {
            throw new Error(`Invalid Next.js project: ${projectInfo.error}`);
        }
        // Get app name if not provided
        let appName = options.name;
        if (!appName) {
            const answers = await inquirer_1.default.prompt([
                {
                    type: 'input',
                    name: 'appName',
                    message: 'What should your desktop app be called?',
                    default: projectInfo.packageName || 'my-desktop-app',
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
        }
        // Generate Electron files
        spinner.text = 'Generating Electron wrapper...';
        await (0, electron_1.generateElectronFiles)(projectPath, {
            appName: appName,
            version: options.version || '1.0.0',
            nextJsPort: projectInfo.port || 3000
        });
        // Setup port management
        spinner.text = 'Setting up port management...';
        const portManager = new port_manager_1.PortManager(projectPath);
        await portManager.setup();
        // Generate GitHub Action if requested
        if (options.githubAction !== false) {
            spinner.text = 'Generating GitHub Action...';
            await (0, github_action_1.generateGitHubAction)(projectPath, appName);
        }
        // Setup git integration if requested
        if (options.git !== false) {
            spinner.text = 'Setting up git integration...';
            await (0, git_1.setupGitIntegration)(projectPath);
        }
        spinner.succeed(chalk_1.default.green('Successfully converted Next.js app to desktop app!'));
        console.log(chalk_1.default.blue('\n📦 What was created:'));
        console.log(chalk_1.default.gray('  • Electron wrapper with auto-updater'));
        console.log(chalk_1.default.gray('  • Port management and process cleanup'));
        console.log(chalk_1.default.gray('  • GitHub Action for automated builds'));
        console.log(chalk_1.default.gray('  • Update server configuration'));
        console.log(chalk_1.default.blue('\n🚀 Next steps:'));
        console.log(chalk_1.default.gray('  1. Commit the generated files:'));
        console.log(chalk_1.default.yellow('     git add . && git commit -m "Add desktop app support"'));
        console.log(chalk_1.default.gray('  2. Push to GitHub and create a release tag:'));
        console.log(chalk_1.default.yellow('     git tag v1.0.0 && git push origin v1.0.0'));
        console.log(chalk_1.default.gray('  3. The GitHub Action will automatically build your desktop app!'));
        console.log(chalk_1.default.gray('  4. Users can download and install your app, and it will auto-update'));
        console.log(chalk_1.default.blue('\n💡 To test locally:'));
        console.log(chalk_1.default.yellow('     npm run electron:dev'));
    }
    catch (error) {
        spinner.fail(chalk_1.default.red('Conversion failed'));
        throw error;
    }
}
//# sourceMappingURL=convert.js.map