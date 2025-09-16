"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.statusCommand = statusCommand;
const chalk_1 = __importDefault(require("chalk"));
const ora_1 = __importDefault(require("ora"));
const dreambees_api_1 = require("../api/dreambees-api");
const config_1 = require("../utils/config");
async function statusCommand() {
    const spinner = (0, ora_1.default)('Checking your account status...').start();
    try {
        const config = await (0, config_1.getConfig)();
        if (!config.apiKey) {
            spinner.stop();
            console.log(chalk_1.default.yellow('🔑 You need to login first. Run: dreambees-desktop login'));
            return;
        }
        const api = new dreambees_api_1.DreamBeesAPI(config.apiKey, config.apiUrl);
        const account = await api.getAccount();
        const apps = await api.getApps();
        spinner.succeed(chalk_1.default.green('Account status retrieved!'));
        console.log(chalk_1.default.blue('\n👤 Account Information:'));
        console.log(chalk_1.default.gray(`   Email: ${account.email}`));
        console.log(chalk_1.default.gray(`   Plan: ${account.plan}`));
        console.log(chalk_1.default.gray(`   Status: ${account.status}`));
        console.log(chalk_1.default.gray(`   Apps published: ${account.appsCount}/${account.maxApps}`));
        if (account.plan === 'PRO') {
            console.log(chalk_1.default.green(`   💳 Billing: $19/month (active)`));
        }
        else {
            console.log(chalk_1.default.yellow(`   💳 Billing: Free plan`));
        }
        if (apps.length > 0) {
            console.log(chalk_1.default.blue('\n📱 Published Apps:'));
            apps.forEach((app, index) => {
                console.log(chalk_1.default.gray(`   ${index + 1}. ${app.name} (${app.latestVersion})`));
                console.log(chalk_1.default.gray(`      Platforms: ${app.platforms.join(', ')}`));
                console.log(chalk_1.default.gray(`      Total versions: ${app.totalVersions}`));
                console.log(chalk_1.default.gray(`      Total downloads: ${app.totalDownloads}`));
                console.log(chalk_1.default.gray(`      Last updated: ${new Date(app.updatedAt).toLocaleDateString()}`));
                console.log('');
            });
        }
        else {
            console.log(chalk_1.default.blue('\n📱 No apps published yet'));
            console.log(chalk_1.default.gray('   Run: dreambees-desktop publish to publish your first app'));
        }
        if (account.plan === 'FREE' && account.appsCount >= 1) {
            console.log(chalk_1.default.yellow('\n💡 Upgrade to Pro to publish unlimited apps!'));
            console.log(chalk_1.default.gray('   Visit: https://dreambees.com/pricing'));
        }
    }
    catch (error) {
        spinner.fail(chalk_1.default.red('Failed to get account status'));
        if (error instanceof Error) {
            if (error.message.includes('401') || error.message.includes('unauthorized')) {
                console.log(chalk_1.default.red('\n❌ Authentication failed. Please login again.'));
                console.log(chalk_1.default.gray('   Run: dreambees-desktop login'));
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
//# sourceMappingURL=status.js.map