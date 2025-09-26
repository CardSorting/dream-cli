#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { convertCommand } from './commands/convert';
const pkg = require('../package.json');

const program = new Command();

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
      await convertCommand(options);
    } catch (error) {
      console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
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
      const { bundleCommand } = await import('./commands/bundle');
      await bundleCommand(options);
    } catch (error) {
      console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

program.parse();
