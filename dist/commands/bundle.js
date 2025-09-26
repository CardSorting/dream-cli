"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.bundleCommand = bundleCommand;
const chalk_1 = __importDefault(require("chalk"));
const ora_1 = __importDefault(require("ora"));
const fs_extra_1 = __importDefault(require("fs-extra"));
const path_1 = __importDefault(require("path"));
const inquirer_1 = __importDefault(require("inquirer"));
const dreamfast_electron_1 = require("../generators/dreamfast-electron");
const git_1 = require("../utils/git");
const port_manager_1 = require("../utils/port-manager");
async function bundleCommand(options) {
    const spinner = (0, ora_1.default)('Initializing DreamFast bundling...').start();
    try {
        // Validate dreamfast project
        spinner.text = 'Validating DreamFast project...';
        const projectPath = path_1.default.resolve(options.path);
        const projectInfo = await validateDreamfastProject(projectPath);
        if (!projectInfo.isValid) {
            throw new Error(`Invalid DreamFast project: ${projectInfo.error}`);
        }
        // Get app name if not provided
        let appName = options.name;
        if (!appName) {
            const answers = await inquirer_1.default.prompt([
                {
                    type: 'input',
                    name: 'appName',
                    message: 'What should your bundled DreamFast app be called?',
                    default: 'DreamFast-Desktop',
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
        // Generate DreamFast Electron files
        spinner.text = 'Generating DreamFast Electron wrapper...';
        await (0, dreamfast_electron_1.generateDreamfastElectronFiles)(projectPath, {
            appName: appName,
            version: options.version || '1.0.0',
            backendPort: parseInt(options.backendPort || '8000'),
            frontendPort: parseInt(options.frontendPort || '3000')
        });
        // Setup port management (optional for DreamFast)
        spinner.text = 'Setting up port management...';
        try {
            const portManager = new port_manager_1.PortManager(projectPath);
            await portManager.setup();
        }
        catch (error) {
            console.log(chalk_1.default.yellow('⚠️  Port management setup skipped (not critical)'));
        }
        // Setup git integration if requested
        if (options.git !== false) {
            spinner.text = 'Setting up git integration...';
            await (0, git_1.setupGitIntegration)(projectPath);
        }
        spinner.succeed(chalk_1.default.green('Successfully bundled DreamFast app!'));
        console.log(chalk_1.default.blue('\n📦 What was created:'));
        console.log(chalk_1.default.gray('  • Electron wrapper for DreamFast backend and frontend'));
        console.log(chalk_1.default.gray('  • Python environment and dependency management'));
        console.log(chalk_1.default.gray('  • Node.js environment for React frontend'));
        console.log(chalk_1.default.gray('  • Port management and process cleanup'));
        console.log(chalk_1.default.blue('\n🚀 Next steps:'));
        console.log(chalk_1.default.gray('  1. Test the bundled app locally:'));
        console.log(chalk_1.default.yellow('     npm run electron:dev'));
        console.log(chalk_1.default.gray('  2. Build for distribution:'));
        console.log(chalk_1.default.yellow('     npm run electron:build'));
        console.log(chalk_1.default.gray('  3. Distribute the built app manually to users'));
        console.log(chalk_1.default.blue('\n💡 To test locally:'));
        console.log(chalk_1.default.yellow('     npm run electron:dev'));
    }
    catch (error) {
        spinner.fail(chalk_1.default.red('Bundling failed'));
        throw error;
    }
}
async function validateDreamfastProject(projectPath) {
    try {
        // Check if project directory exists
        if (!await fs_extra_1.default.pathExists(projectPath)) {
            return { isValid: false, error: 'Project directory does not exist' };
        }
        // Check for backend directory and requirements
        const backendPath = path_1.default.join(projectPath, 'backend');
        if (!await fs_extra_1.default.pathExists(backendPath)) {
            return { isValid: false, error: 'Backend directory not found' };
        }
        const requirementsPath = path_1.default.join(backendPath, 'config', 'requirements.txt');
        if (!await fs_extra_1.default.pathExists(requirementsPath)) {
            return { isValid: false, error: 'Backend requirements.txt not found' };
        }
        // Check for frontend directory and package.json
        const frontendPath = path_1.default.join(projectPath, 'frontend');
        if (!await fs_extra_1.default.pathExists(frontendPath)) {
            return { isValid: false, error: 'Frontend directory not found' };
        }
        const packageJsonPath = path_1.default.join(frontendPath, 'package.json');
        if (!await fs_extra_1.default.pathExists(packageJsonPath)) {
            return { isValid: false, error: 'Frontend package.json not found' };
        }
        // Check for FastAPI backend
        const fastapiBackendPath = path_1.default.join(backendPath, 'src', 'fastapi_backend.py');
        if (!await fs_extra_1.default.pathExists(fastapiBackendPath)) {
            return { isValid: false, error: 'FastAPI backend not found' };
        }
        // Check for startup scripts
        const startupScriptPath = path_1.default.join(backendPath, 'scripts', 'start_fullstack.py');
        if (!await fs_extra_1.default.pathExists(startupScriptPath)) {
            return { isValid: false, error: 'Startup script not found' };
        }
        return { isValid: true };
    }
    catch (error) {
        return { isValid: false, error: `Validation error: ${error}` };
    }
}
//# sourceMappingURL=bundle.js.map