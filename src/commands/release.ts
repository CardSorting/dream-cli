import chalk from 'chalk';
import ora from 'ora';
import fs from 'fs-extra';
import path from 'path';
import inquirer from 'inquirer';
import { ReleaseManager } from '../update-server/release-manager';

export interface ReleaseOptions {
  file?: string;
  name?: string;
  version?: string;
  platform?: string;
  directory?: string;
  notes?: string;
}

export async function releaseCommand(options: ReleaseOptions): Promise<void> {
  const spinner = ora('Preparing to add release...').start();

  try {
    const releasesDir = path.resolve(options.directory || './releases');
    
    // Ensure releases directory exists
    await fs.ensureDir(releasesDir);

    // Get file path
    let filePath = options.file;
    if (!filePath) {
      spinner.stop();
      const answers = await inquirer.prompt([
        {
          type: 'input',
          name: 'filePath',
          message: 'Path to your built app file (.exe, .dmg, .deb):',
          validate: (input: string) => {
            if (!input.trim()) {
              return 'File path is required';
            }
            if (!fs.existsSync(input)) {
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
    if (!filePath || !await fs.pathExists(filePath)) {
      throw new Error(`File not found: ${filePath}`);
    }

    // Get app name
    let appName = options.name;
    if (!appName) {
      spinner.stop();
      const answers = await inquirer.prompt([
        {
          type: 'input',
          name: 'appName',
          message: 'App name:',
          default: path.basename(filePath!, path.extname(filePath!)),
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
      spinner.start();
    }

    // Get version
    let version = options.version;
    if (!version) {
      spinner.stop();
      const answers = await inquirer.prompt([
        {
          type: 'input',
          name: 'version',
          message: 'Version:',
          default: '1.0.0',
          validate: (input: string) => {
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
      const ext = path.extname(filePath!).toLowerCase();
      if (ext === '.exe') platform = 'win';
      else if (ext === '.dmg') platform = 'mac';
      else if (ext === '.deb' || ext === '.appimage') platform = 'linux';
      else {
        spinner.stop();
        const answers = await inquirer.prompt([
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
      const answers = await inquirer.prompt([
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
    const releaseManager = new ReleaseManager(releasesDir);

    // Add release
    spinner.text = 'Adding release to local server...';
    const fileStats = await fs.stat(filePath!);
    const fileSize = fileStats.size;

    console.log(chalk.blue(`\n📦 Adding ${appName} v${version} (${platform})`));
    console.log(chalk.gray(`   File: ${path.basename(filePath!)}`));
    console.log(chalk.gray(`   Size: ${(fileSize / 1024 / 1024).toFixed(2)} MB`));

    // Create app directory and copy file
    const appPath = path.join(releasesDir, appName!);
    const versionPath = path.join(appPath, 'releases', version!);
    await fs.ensureDir(versionPath);
    
    const fileName = path.basename(filePath!);
    const targetFilePath = path.join(versionPath, fileName);
    await fs.copy(filePath!, targetFilePath);

    // Create release metadata
    const release = await releaseManager.createRelease({
      app: appName!,
      version: version!,
      platforms: [platform!],
      release_notes: releaseNotes || ''
    });

    spinner.succeed(chalk.green('Release added successfully!'));

    console.log(chalk.blue('\n🎉 Release Information:'));
    console.log(chalk.gray(`   App: ${appName}`));
    console.log(chalk.gray(`   Version: ${version}`));
    console.log(chalk.gray(`   Platform: ${platform}`));
    console.log(chalk.gray(`   File: ${fileName}`));
    
    if (releaseNotes) {
      console.log(chalk.blue('\n📝 Release notes:'));
      console.log(chalk.gray(`   ${releaseNotes}`));
    }

    console.log(chalk.blue('\n🔄 Update checking:'));
    console.log(chalk.gray(`   Your desktop app will check: http://localhost:3001/api/apps/${appName}/latest?platform=${platform}`));
    console.log(chalk.gray(`   Start server with: dream-cli server --directory ${releasesDir}`));

  } catch (error) {
    spinner.fail(chalk.red('Failed to add release'));
    
    if (error instanceof Error) {
      console.error(chalk.red('\nError:'), error.message);
    } else {
      console.error(chalk.red('\nError:'), error);
    }
    
    throw error;
  }
}
