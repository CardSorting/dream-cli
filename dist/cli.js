#!/usr/bin/env node
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const commander_1 = require("commander");
const chalk_1 = __importDefault(require("chalk"));
const convert_1 = require("./commands/convert");
const package_json_1 = require("../package.json");
const program = new commander_1.Command();
program
    .name('dream-cli')
    .description('Private internal CLI tool for converting Next.js apps to desktop applications')
    .version(package_json_1.version);
program
    .command('convert')
    .description('Convert a Next.js app to a desktop application')
    .option('-p, --path <path>', 'Path to the Next.js project', '.')
    .option('-n, --name <name>', 'Name of the desktop app')
    .option('-v, --version <version>', 'Version of the desktop app', '1.0.0')
    .option('--no-git', 'Skip git integration')
    .option('--no-github-action', 'Skip GitHub Action setup')
    .action(async (options) => {
    try {
        await (0, convert_1.convertCommand)(options);
    }
    catch (error) {
        console.error(chalk_1.default.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
    }
});
program
    .command('server')
    .description('Start local update server for managing app releases')
    .option('-p, --port <port>', 'Port to run the server on', '3001')
    .option('-d, --directory <dir>', 'Directory to store app releases', './releases')
    .action(async (options) => {
    try {
        const { startUpdateServer } = await Promise.resolve().then(() => __importStar(require('./commands/update-server')));
        await startUpdateServer({
            port: parseInt(options.port),
            directory: options.directory
        });
    }
    catch (error) {
        console.error(chalk_1.default.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
    }
});
program
    .command('release')
    .description('Add a new release to your local update server')
    .option('-f, --file <file>', 'Path to the built app file (.exe, .dmg, .deb)')
    .option('-n, --name <name>', 'Name of the app')
    .option('-v, --version <version>', 'Version of the app')
    .option('-p, --platform <platform>', 'Platform (win, mac, linux)')
    .option('-d, --directory <dir>', 'Releases directory', './releases')
    .option('--notes <notes>', 'Release notes for this version')
    .action(async (options) => {
    try {
        const { releaseCommand } = await Promise.resolve().then(() => __importStar(require('./commands/release')));
        await releaseCommand(options);
    }
    catch (error) {
        console.error(chalk_1.default.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
    }
});
program
    .command('list')
    .description('List all apps and releases in your local server')
    .option('-d, --directory <dir>', 'Releases directory', './releases')
    .action(async (options) => {
    try {
        const { listCommand } = await Promise.resolve().then(() => __importStar(require('./commands/list')));
        await listCommand(options);
    }
    catch (error) {
        console.error(chalk_1.default.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
    }
});
program.parse();
//# sourceMappingURL=cli.js.map