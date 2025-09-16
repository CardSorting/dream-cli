"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.configCommand = configCommand;
const chalk_1 = __importDefault(require("chalk"));
const config_1 = require("../utils/config");
async function configCommand(options) {
    try {
        const config = await (0, config_1.getConfig)();
        if (options.apiUrl) {
            await (0, config_1.saveConfig)({ apiUrl: options.apiUrl });
            console.log(chalk_1.default.green('✅ API URL updated successfully!'));
            console.log(chalk_1.default.gray(`   New API URL: ${options.apiUrl}`));
        }
        else {
            // Show current configuration
            console.log(chalk_1.default.blue('\n⚙️  Current Configuration:'));
            console.log(chalk_1.default.gray(`   API URL: ${config.apiUrl || 'http://localhost:3000/api (default)'}`));
            console.log(chalk_1.default.gray(`   API Key: ${config.apiKey ? '***' + config.apiKey.slice(-4) : 'Not set'}`));
            console.log(chalk_1.default.gray(`   Last Login: ${config.lastLogin || 'Never'}`));
            console.log(chalk_1.default.blue('\n💡 Usage:'));
            console.log(chalk_1.default.gray('   dreambees-desktop config --api-url <url>  # Set API URL'));
            console.log(chalk_1.default.gray('   dreambees-desktop config                 # Show current config'));
        }
    }
    catch (error) {
        console.error(chalk_1.default.red('Error:'), error instanceof Error ? error.message : error);
        throw error;
    }
}
//# sourceMappingURL=config.js.map