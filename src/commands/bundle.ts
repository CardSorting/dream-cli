import chalk from 'chalk';
import ora from 'ora';
import fs from 'fs-extra';
import path from 'path';
import execa from 'execa';
import inquirer from 'inquirer';
import { generateDreamfastElectronFiles } from '../generators/dreamfast-electron';
import { setupGitIntegration } from '../utils/git';
import { PortManager } from '../utils/port-manager';

export interface BundleOptions {
  path: string;
  name?: string;
  version?: string;
  backendPort?: string;
  frontendPort?: string;
  git?: boolean;
}

export async function bundleCommand(options: BundleOptions): Promise<void> {
  const spinner = ora('Initializing DreamFast bundling...').start();

  try {
    // Validate dreamfast project
    spinner.text = 'Validating DreamFast project...';
    const projectPath = path.resolve(options.path);
    const projectInfo = await validateDreamfastProject(projectPath);
    
    if (!projectInfo.isValid) {
      throw new Error(`Invalid DreamFast project: ${projectInfo.error}`);
    }

    // Get app name if not provided
    let appName = options.name;
    if (!appName) {
      const answers = await inquirer.prompt([
        {
          type: 'input',
          name: 'appName',
          message: 'What should your bundled DreamFast app be called?',
          default: 'DreamFast-Desktop',
          validate: (input: string) => {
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
    await generateDreamfastElectronFiles(projectPath, {
      appName: appName!,
      version: options.version || '1.0.0',
      backendPort: parseInt(options.backendPort || '8000'),
      frontendPort: parseInt(options.frontendPort || '3000')
    });

    // Setup port management (optional for DreamFast)
    spinner.text = 'Setting up port management...';
    try {
      const portManager = new PortManager(projectPath);
      await portManager.setup();
    } catch (error) {
      console.log(chalk.yellow('⚠️  Port management setup skipped (not critical)'));
    }


    // Setup git integration if requested
    if (options.git !== false) {
      spinner.text = 'Setting up git integration...';
      await setupGitIntegration(projectPath);
    }

    spinner.succeed(chalk.green('Successfully bundled DreamFast app!'));

    console.log(chalk.blue('\n📦 What was created:'));
    console.log(chalk.gray('  • Electron wrapper for DreamFast backend and frontend'));
    console.log(chalk.gray('  • Python environment and dependency management'));
    console.log(chalk.gray('  • Node.js environment for React frontend'));
    console.log(chalk.gray('  • Port management and process cleanup'));

    console.log(chalk.blue('\n🚀 Next steps:'));
    console.log(chalk.gray('  1. Test the bundled app locally:'));
    console.log(chalk.yellow('     npm run electron:dev'));
    console.log(chalk.gray('  2. Build for distribution:'));
    console.log(chalk.yellow('     npm run electron:build'));
    console.log(chalk.gray('  3. Distribute the built app manually to users'));

    console.log(chalk.blue('\n💡 To test locally:'));
    console.log(chalk.yellow('     npm run electron:dev'));

  } catch (error) {
    spinner.fail(chalk.red('Bundling failed'));
    throw error;
  }
}

async function validateDreamfastProject(projectPath: string): Promise<{isValid: boolean, error?: string}> {
  try {
    // Check if project directory exists
    if (!await fs.pathExists(projectPath)) {
      return { isValid: false, error: 'Project directory does not exist' };
    }

    // Check for backend directory and requirements
    const backendPath = path.join(projectPath, 'backend');
    if (!await fs.pathExists(backendPath)) {
      return { isValid: false, error: 'Backend directory not found' };
    }

    const requirementsPath = path.join(backendPath, 'config', 'requirements.txt');
    if (!await fs.pathExists(requirementsPath)) {
      return { isValid: false, error: 'Backend requirements.txt not found' };
    }

    // Check for frontend directory and package.json
    const frontendPath = path.join(projectPath, 'frontend');
    if (!await fs.pathExists(frontendPath)) {
      return { isValid: false, error: 'Frontend directory not found' };
    }

    const packageJsonPath = path.join(frontendPath, 'package.json');
    if (!await fs.pathExists(packageJsonPath)) {
      return { isValid: false, error: 'Frontend package.json not found' };
    }

    // Check for FastAPI backend
    const fastapiBackendPath = path.join(backendPath, 'src', 'fastapi_backend.py');
    if (!await fs.pathExists(fastapiBackendPath)) {
      return { isValid: false, error: 'FastAPI backend not found' };
    }

    // Check for startup scripts
    const startupScriptPath = path.join(backendPath, 'scripts', 'start_fullstack.py');
    if (!await fs.pathExists(startupScriptPath)) {
      return { isValid: false, error: 'Startup script not found' };
    }

    return { isValid: true };
  } catch (error) {
    return { isValid: false, error: `Validation error: ${error}` };
  }
}
