"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.loginCommand = loginCommand;
const chalk_1 = __importDefault(require("chalk"));
const ora_1 = __importDefault(require("ora"));
const inquirer_1 = __importDefault(require("inquirer"));
const dreambees_api_1 = require("../api/dreambees-api");
const config_1 = require("../utils/config");
async function loginCommand(options) {
    const spinner = (0, ora_1.default)('Authenticating with DreamBees...').start();
    try {
        let apiKey = options.apiKey;
        if (!apiKey) {
            spinner.stop();
            const answers = await inquirer_1.default.prompt([
                {
                    type: 'password',
                    name: 'apiKey',
                    message: 'Enter your DreamBees API key:',
                    validate: (input) => {
                        if (!input.trim()) {
                            return 'API key is required';
                        }
                        return true;
                    }
                }
            ]);
            apiKey = answers.apiKey;
            spinner.start();
        }
        // Test the API key
        const config = await (0, config_1.getConfig)();
        const api = new dreambees_api_1.DreamBeesAPI(apiKey, config.apiUrl);
        const account = await api.getAccount();
        // Save the API key
        await (0, config_1.saveConfig)({ apiKey });
        spinner.succeed(chalk_1.default.green('Successfully logged in!'));
        console.log(chalk_1.default.blue('\n👋 Welcome to DreamBees!'));
        console.log(chalk_1.default.gray(`   Account: ${account.email}`));
        console.log(chalk_1.default.gray(`   Plan: ${account.plan}`));
        console.log(chalk_1.default.gray(`   Status: ${account.status}`));
        console.log(chalk_1.default.gray(`   Apps: ${account.appsCount}/${account.maxApps}`));
        if (account.plan === 'FREE') {
            console.log(chalk_1.default.yellow('\n💡 Upgrade to Pro ($19/month) to publish unlimited apps!'));
            console.log(chalk_1.default.gray('   Visit: https://dreambees.com/pricing'));
        }
        console.log(chalk_1.default.blue('\n🚀 Next steps:'));
        console.log(chalk_1.default.gray('   1. Build your desktop app locally'));
        console.log(chalk_1.default.gray('   2. Run: dreambees-desktop publish'));
        console.log(chalk_1.default.gray('   3. Your app will auto-update for users!'));
    }
    catch (error) {
        spinner.fail(chalk_1.default.red('Login failed'));
        if (error instanceof Error) {
            if (error.message.includes('401') || error.message.includes('unauthorized')) {
                console.log(chalk_1.default.red('\n❌ Invalid API key. Please check your key and try again.'));
                console.log(chalk_1.default.gray('   Get your API key at: https://dreambees.com/dashboard'));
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
//# sourceMappingURL=login.js.map