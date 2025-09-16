import chalk from 'chalk';
import ora from 'ora';
import fs from 'fs-extra';
import path from 'path';
import { AppManager } from '../update-server/app-manager';

export interface ListOptions {
  directory?: string;
}

export async function listCommand(options: ListOptions): Promise<void> {
  const spinner = ora('Loading apps and releases...').start();

  try {
    const releasesDir = path.resolve(options.directory || './releases');
    
    // Check if releases directory exists
    if (!await fs.pathExists(releasesDir)) {
      spinner.stop();
      console.log(chalk.yellow('📁 No releases directory found.'));
      console.log(chalk.gray(`   Directory: ${releasesDir}`));
      console.log(chalk.gray('   Run: dream-cli release to add your first release'));
      return;
    }

    // Initialize app manager
    const appManager = new AppManager(releasesDir);
    const apps = await appManager.getAllApps();

    spinner.succeed(chalk.green('Apps and releases loaded!'));

    if (apps.length === 0) {
      console.log(chalk.blue('\n📱 No apps found'));
      console.log(chalk.gray('   Run: dream-cli release to add your first release'));
      return;
    }

    console.log(chalk.blue('\n📱 Available Apps:'));
    
    for (const app of apps) {
      console.log(chalk.gray(`\n   ${app.name} (${app.latestVersion})`));
      console.log(chalk.gray(`   Platforms: ${app.platforms.join(', ')}`));
      console.log(chalk.gray(`   Total versions: ${app.releases.length}`));
      console.log(chalk.gray(`   Last updated: ${new Date(app.updatedAt).toLocaleDateString()}`));
      
      // Show recent versions
      if (app.releases && app.releases.length > 0) {
        console.log(chalk.gray('   Recent versions:'));
        app.releases.slice(0, 3).forEach((release: any) => {
          console.log(chalk.gray(`     • v${release.version} (${release.platform})`));
        });
        if (app.releases.length > 3) {
          console.log(chalk.gray(`     ... and ${app.releases.length - 3} more`));
        }
      }
    }

    console.log(chalk.blue('\n💡 Next steps:'));
    console.log(chalk.gray('   • Start update server: dream-cli server'));
    console.log(chalk.gray('   • Add new release: dream-cli release'));
    console.log(chalk.gray('   • View server admin: http://localhost:3001/admin'));

  } catch (error) {
    spinner.fail(chalk.red('Failed to load apps'));
    
    if (error instanceof Error) {
      console.error(chalk.red('\nError:'), error.message);
    } else {
      console.error(chalk.red('\nError:'), error);
    }
    
    throw error;
  }
}
