import path from 'path';
import fs from 'fs-extra';
import chalk from 'chalk';
import { UpdateServer } from '../update-server/server';

export interface UpdateServerOptions {
  port: number;
  directory: string;
}

export async function startUpdateServer(options: UpdateServerOptions): Promise<void> {
  const releasesDir = path.resolve(options.directory);
  
  // Ensure releases directory exists
  await fs.ensureDir(releasesDir);
  
  const server = new UpdateServer({
    port: options.port,
    appsDirectory: releasesDir
  });

  await server.start();
  
  console.log(chalk.green(`🚀 Update server running on http://localhost:${options.port}`));
  console.log(chalk.blue(`📁 Serving apps from: ${releasesDir}`));
  console.log(chalk.gray(`🌐 Admin panel: http://localhost:${options.port}/admin`));
  console.log(chalk.gray('Press Ctrl+C to stop the server'));
  
  // Keep the process alive
  process.on('SIGINT', () => {
    console.log(chalk.yellow('\n👋 Shutting down update server...'));
    process.exit(0);
  });
  
  // Keep the process running
  await new Promise(() => {});
}
