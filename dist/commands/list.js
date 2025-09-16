"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.listCommand = listCommand;
const chalk_1 = __importDefault(require("chalk"));
const ora_1 = __importDefault(require("ora"));
const fs_extra_1 = __importDefault(require("fs-extra"));
const path_1 = __importDefault(require("path"));
const app_manager_1 = require("../update-server/app-manager");
async function listCommand(options) {
    const spinner = (0, ora_1.default)('Loading apps and releases...').start();
    try {
        const releasesDir = path_1.default.resolve(options.directory || './releases');
        // Check if releases directory exists
        if (!await fs_extra_1.default.pathExists(releasesDir)) {
            spinner.stop();
            console.log(chalk_1.default.yellow('📁 No releases directory found.'));
            console.log(chalk_1.default.gray(`   Directory: ${releasesDir}`));
            console.log(chalk_1.default.gray('   Run: dream-cli release to add your first release'));
            return;
        }
        // Initialize app manager
        const appManager = new app_manager_1.AppManager(releasesDir);
        const apps = await appManager.getAllApps();
        spinner.succeed(chalk_1.default.green('Apps and releases loaded!'));
        if (apps.length === 0) {
            console.log(chalk_1.default.blue('\n📱 No apps found'));
            console.log(chalk_1.default.gray('   Run: dream-cli release to add your first release'));
            return;
        }
        console.log(chalk_1.default.blue('\n📱 Available Apps:'));
        for (const app of apps) {
            console.log(chalk_1.default.gray(`\n   ${app.name} (${app.latestVersion})`));
            console.log(chalk_1.default.gray(`   Platforms: ${app.platforms.join(', ')}`));
            console.log(chalk_1.default.gray(`   Total versions: ${app.releases.length}`));
            console.log(chalk_1.default.gray(`   Last updated: ${new Date(app.updatedAt).toLocaleDateString()}`));
            // Show recent versions
            if (app.releases && app.releases.length > 0) {
                console.log(chalk_1.default.gray('   Recent versions:'));
                app.releases.slice(0, 3).forEach((release) => {
                    console.log(chalk_1.default.gray(`     • v${release.version} (${release.platform})`));
                });
                if (app.releases.length > 3) {
                    console.log(chalk_1.default.gray(`     ... and ${app.releases.length - 3} more`));
                }
            }
        }
        console.log(chalk_1.default.blue('\n💡 Next steps:'));
        console.log(chalk_1.default.gray('   • Start update server: dream-cli server'));
        console.log(chalk_1.default.gray('   • Add new release: dream-cli release'));
        console.log(chalk_1.default.gray('   • View server admin: http://localhost:3001/admin'));
    }
    catch (error) {
        spinner.fail(chalk_1.default.red('Failed to load apps'));
        if (error instanceof Error) {
            console.error(chalk_1.default.red('\nError:'), error.message);
        }
        else {
            console.error(chalk_1.default.red('\nError:'), error);
        }
        throw error;
    }
}
//# sourceMappingURL=list.js.map