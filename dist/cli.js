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
const pkg = require('../package.json');
const program = new commander_1.Command();
program
    .name('dream-cli')
    .description('Private internal CLI tool for converting Next.js apps to desktop applications')
    .version(pkg.version);
program
    .command('convert')
    .description('Convert a Next.js app to a desktop application')
    .option('-p, --path <path>', 'Path to the Next.js project', '.')
    .option('-n, --name <name>', 'Name of the desktop app')
    .option('-v, --version <version>', 'Version of the desktop app', '1.0.0')
    .option('--no-git', 'Skip git integration')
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
    .command('bundle')
    .description('Bundle dreamfast backend and frontend into a desktop application')
    .option('-p, --path <path>', 'Path to the dreamfast project', '.')
    .option('-n, --name <name>', 'Name of the bundled app')
    .option('-v, --version <version>', 'Version of the bundled app', '1.0.0')
    .option('--backend-port <port>', 'Backend port', '8000')
    .option('--frontend-port <port>', 'Frontend port', '3000')
    .option('--no-git', 'Skip git integration')
    .action(async (options) => {
    try {
        const { bundleCommand } = await Promise.resolve().then(() => __importStar(require('./commands/bundle')));
        await bundleCommand(options);
    }
    catch (error) {
        console.error(chalk_1.default.red('Error:'), error instanceof Error ? error.message : error);
        process.exit(1);
    }
});
program.parse();
//# sourceMappingURL=cli.js.map