"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.jobStatusCommand = jobStatusCommand;
const chalk_1 = __importDefault(require("chalk"));
const ora_1 = __importDefault(require("ora"));
const dreambees_api_1 = require("../api/dreambees-api");
const config_1 = require("../utils/config");
async function jobStatusCommand(jobId) {
    const spinner = (0, ora_1.default)('Checking job status...').start();
    try {
        const config = await (0, config_1.getConfig)();
        if (!config.apiKey) {
            spinner.stop();
            console.log(chalk_1.default.yellow('🔑 You need to login first. Run: dreambees-desktop login'));
            return;
        }
        const api = new dreambees_api_1.DreamBeesAPI(config.apiKey, config.apiUrl);
        const jobStatus = await api.getJobStatus(jobId);
        spinner.succeed(chalk_1.default.green('Job status retrieved!'));
        console.log(chalk_1.default.blue('\n📋 Job Information:'));
        console.log(chalk_1.default.gray(`   Job ID: ${jobId}`));
        console.log(chalk_1.default.gray(`   Status: ${jobStatus.status}`));
        if (jobStatus.appName) {
            console.log(chalk_1.default.gray(`   App: ${jobStatus.appName}`));
        }
        if (jobStatus.version) {
            console.log(chalk_1.default.gray(`   Version: ${jobStatus.version}`));
        }
        if (jobStatus.platform) {
            console.log(chalk_1.default.gray(`   Platform: ${jobStatus.platform}`));
        }
        if (jobStatus.progress) {
            console.log(chalk_1.default.gray(`   Progress: ${jobStatus.progress}%`));
        }
        if (jobStatus.error) {
            console.log(chalk_1.default.red(`   Error: ${jobStatus.error}`));
        }
        if (jobStatus.createdAt) {
            console.log(chalk_1.default.gray(`   Created: ${new Date(jobStatus.createdAt).toLocaleString()}`));
        }
        if (jobStatus.completedAt) {
            console.log(chalk_1.default.gray(`   Completed: ${new Date(jobStatus.completedAt).toLocaleString()}`));
        }
        // Show status-specific messages
        switch (jobStatus.status) {
            case 'waiting':
                console.log(chalk_1.default.yellow('\n⏳ Job is waiting in queue...'));
                break;
            case 'active':
                console.log(chalk_1.default.blue('\n🔄 Job is currently processing...'));
                break;
            case 'completed':
                console.log(chalk_1.default.green('\n✅ Job completed successfully!'));
                if (jobStatus.downloadUrl) {
                    console.log(chalk_1.default.blue('\n🎉 Your app is now live!'));
                    console.log(chalk_1.default.gray(`   Download URL: ${jobStatus.downloadUrl}`));
                }
                break;
            case 'failed':
                console.log(chalk_1.default.red('\n❌ Job failed'));
                if (jobStatus.error) {
                    console.log(chalk_1.default.red(`   Error: ${jobStatus.error}`));
                }
                break;
            default:
                console.log(chalk_1.default.gray(`\n📊 Status: ${jobStatus.status}`));
        }
    }
    catch (error) {
        spinner.fail(chalk_1.default.red('Failed to get job status'));
        if (error instanceof Error) {
            if (error.message.includes('401') || error.message.includes('unauthorized')) {
                console.log(chalk_1.default.red('\n❌ Authentication failed. Please login again.'));
                console.log(chalk_1.default.gray('   Run: dreambees-desktop login'));
            }
            else if (error.message.includes('404')) {
                console.log(chalk_1.default.red('\n❌ Job not found. Please check the job ID.'));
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
//# sourceMappingURL=job-status.js.map