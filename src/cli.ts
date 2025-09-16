#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { convertCommand } from './commands/convert';
import { version } from '../package.json';

const program = new Command();

program
  .name('dream-cli')
  .description('Private internal CLI tool for converting Next.js apps to desktop applications')
  .version(version);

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
      await convertCommand(options);
    } catch (error) {
      console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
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
      const { startUpdateServer } = await import('./commands/update-server');
      await startUpdateServer({
        port: parseInt(options.port),
        directory: options.directory
      });
    } catch (error) {
      console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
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
      const { releaseCommand } = await import('./commands/release');
      await releaseCommand(options);
    } catch (error) {
      console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

program
  .command('list')
  .description('List all apps and releases in your local server')
  .option('-d, --directory <dir>', 'Releases directory', './releases')
  .action(async (options) => {
    try {
      const { listCommand } = await import('./commands/list');
      await listCommand(options);
    } catch (error) {
      console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

program.parse();
