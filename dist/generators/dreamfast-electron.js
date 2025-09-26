"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateDreamfastElectronFiles = generateDreamfastElectronFiles;
const fs_extra_1 = __importDefault(require("fs-extra"));
const path_1 = __importDefault(require("path"));
async function generateDreamfastElectronFiles(projectPath, config) {
    const electronDir = path_1.default.join(projectPath, 'electron');
    // Create electron directory
    await fs_extra_1.default.ensureDir(electronDir);
    // Generate main.js for DreamFast
    await fs_extra_1.default.writeFile(path_1.default.join(electronDir, 'main.js'), generateDreamfastMainJs(config));
    // Generate preload.js
    await fs_extra_1.default.writeFile(path_1.default.join(electronDir, 'preload.js'), generatePreloadJs());
    // Generate package.json for electron
    await fs_extra_1.default.writeFile(path_1.default.join(electronDir, 'package.json'), generateElectronPackageJson(config));
    // Generate Python environment setup script
    await fs_extra_1.default.writeFile(path_1.default.join(electronDir, 'setup-python-env.js'), generatePythonEnvSetupScript(projectPath));
    // Generate startup script for DreamFast
    await fs_extra_1.default.writeFile(path_1.default.join(electronDir, 'start-dreamfast.js'), generateDreamfastStartupScript(config));
    // Update main package.json
    await updateMainPackageJson(projectPath, config);
    // Generate electron builder config
    await fs_extra_1.default.writeFile(path_1.default.join(projectPath, 'electron-builder.json'), generateElectronBuilderConfig(config));
    // Generate Python requirements installer
    await fs_extra_1.default.writeFile(path_1.default.join(electronDir, 'install-python-deps.js'), generatePythonDepsInstaller(projectPath));
}
function generateDreamfastMainJs(config) {
    return `const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const { spawn, exec } = require('child_process');
const kill = require('tree-kill');
const portfinder = require('portfinder');
const fs = require('fs-extra');

let mainWindow;
let backendProcess;
let frontendProcess;
let backendPort = ${config.backendPort};
let frontendPort = ${config.frontendPort};

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    icon: path.join(__dirname, 'assets/icon.png'), // Add your app icon
    title: '${config.appName}',
    show: false,
    minWidth: 1200,
    minHeight: 800
  });

  // Start DreamFast services
  startDreamfastServices();

  // Load the app once services are ready
  setTimeout(() => {
    mainWindow.loadURL(\`http://localhost:\${frontendPort}\`);
    mainWindow.show();
  }, 10000); // Give more time for both services to start

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Handle external links
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

async function startDreamfastServices() {
  try {
    // Find available ports
    backendPort = await portfinder.getPortPromise({ port: ${config.backendPort} });
    frontendPort = await portfinder.getPortPromise({ port: ${config.frontendPort} });
    
    console.log(\`Starting DreamFast services...\`);
    console.log(\`Backend will be on port \${backendPort}\`);
    console.log(\`Frontend will be on port \${frontendPort}\`);
    
    // Start Python backend
    await startPythonBackend();
    
    // Wait a moment for backend to start
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Start React frontend
    await startReactFrontend();
    
  } catch (error) {
    console.error('Failed to start DreamFast services:', error);
  }
}

async function startPythonBackend() {
  try {
    const backendScript = path.join(__dirname, '..', 'backend', 'scripts', 'start_fastapi.py');
    
    // Check if Python script exists
    if (!await fs.pathExists(backendScript)) {
      throw new Error(\`Backend script not found: \${backendScript}\`);
    }
    
    console.log(\`Starting Python backend on port \${backendPort}...\`);
    
    // Start Python backend with custom port
    backendProcess = spawn('python3', [
      backendScript,
      '--host', '127.0.0.1',
      '--port', backendPort.toString(),
      '--log-level', 'info'
    ], {
      cwd: path.join(__dirname, '..'),
      stdio: 'pipe'
    });

    backendProcess.stdout.on('data', (data) => {
      console.log(\`Backend: \${data}\`);
    });

    backendProcess.stderr.on('data', (data) => {
      console.error(\`Backend Error: \${data}\`);
    });

    backendProcess.on('close', (code) => {
      console.log(\`Backend process exited with code \${code}\`);
    });

  } catch (error) {
    console.error('Failed to start Python backend:', error);
  }
}

async function startReactFrontend() {
  try {
    const frontendDir = path.join(__dirname, '..', 'frontend');
    
    // Check if frontend directory exists
    if (!await fs.pathExists(frontendDir)) {
      throw new Error(\`Frontend directory not found: \${frontendDir}\`);
    }
    
    // Check if node_modules exists, install if not
    const nodeModulesPath = path.join(frontendDir, 'node_modules');
    if (!await fs.pathExists(nodeModulesPath)) {
      console.log('Installing frontend dependencies...');
      await installFrontendDependencies(frontendDir);
    }
    
    console.log(\`Starting React frontend on port \${frontendPort}...\`);
    
    // Start React frontend with custom port
    frontendProcess = spawn('npm', ['run', 'dev', '--', '--port', frontendPort.toString()], {
      cwd: frontendDir,
      stdio: 'pipe'
    });

    frontendProcess.stdout.on('data', (data) => {
      console.log(\`Frontend: \${data}\`);
    });

    frontendProcess.stderr.on('data', (data) => {
      console.error(\`Frontend Error: \${data}\`);
    });

    frontendProcess.on('close', (code) => {
      console.log(\`Frontend process exited with code \${code}\`);
    });

  } catch (error) {
    console.error('Failed to start React frontend:', error);
  }
}

async function installFrontendDependencies(frontendDir) {
  return new Promise((resolve, reject) => {
    const installProcess = spawn('npm', ['install'], {
      cwd: frontendDir,
      stdio: 'pipe'
    });

    installProcess.stdout.on('data', (data) => {
      console.log(\`npm install: \${data}\`);
    });

    installProcess.stderr.on('data', (data) => {
      console.error(\`npm install error: \${data}\`);
    });

    installProcess.on('close', (code) => {
      if (code === 0) {
        console.log('Frontend dependencies installed successfully');
        resolve();
      } else {
        reject(new Error(\`npm install failed with code \${code}\`));
      }
    });
  });
}

function cleanup() {
  console.log('Cleaning up DreamFast processes...');
  
  if (backendProcess) {
    console.log('Stopping Python backend...');
    kill(backendProcess.pid, 'SIGTERM', (err) => {
      if (err) {
        console.error('Error killing backend process:', err);
      }
    });
  }
  
  if (frontendProcess) {
    console.log('Stopping React frontend...');
    kill(frontendProcess.pid, 'SIGTERM', (err) => {
      if (err) {
        console.error('Error killing frontend process:', err);
      }
    });
  }
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  cleanup();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.on('before-quit', () => {
  cleanup();
});

// IPC handlers
ipcMain.handle('get-app-version', () => {
  return app.getVersion();
});

ipcMain.handle('get-service-status', () => {
  return {
    backend: {
      running: backendProcess && !backendProcess.killed,
      port: backendPort
    },
    frontend: {
      running: frontendProcess && !frontendProcess.killed,
      port: frontendPort
    }
  };
});

ipcMain.handle('restart-services', async () => {
  try {
    cleanup();
    await new Promise(resolve => setTimeout(resolve, 2000));
    await startDreamfastServices();
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});
`;
}
function generatePreloadJs() {
    return `const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  getServiceStatus: () => ipcRenderer.invoke('get-service-status'),
  restartServices: () => ipcRenderer.invoke('restart-services'),
  platform: process.platform,
  arch: process.arch
});
`;
}
function generateElectronPackageJson(config) {
    return JSON.stringify({
        name: `${config.appName}-electron`,
        version: config.version,
        description: `Desktop version of ${config.appName}`,
        main: 'main.js',
        scripts: {
            start: 'electron .',
            'build:win': 'electron-builder --win',
            'build:mac': 'electron-builder --mac',
            'build:linux': 'electron-builder --linux',
            'build:all': 'electron-builder --win --mac --linux',
            'setup-env': 'node setup-python-env.js',
            'install-deps': 'node install-python-deps.js'
        },
        dependencies: {
            'electron': '^27.0.0',
            'tree-kill': '^1.2.2',
            'portfinder': '^1.0.32',
            'fs-extra': '^11.1.1'
        },
        devDependencies: {
            'electron-builder': '^24.6.4'
        }
    }, null, 2);
}
function generateElectronBuilderConfig(config) {
    return JSON.stringify({
        appId: `com.dreambees.${config.appName.toLowerCase()}`,
        productName: config.appName,
        directories: {
            output: 'dist-electron'
        },
        files: [
            'electron/**/*',
            'node_modules/**/*',
            'backend/**/*',
            'frontend/**/*',
            'package.json',
            'electron-builder.json'
        ],
        extraResources: [
            {
                from: 'backend',
                to: 'backend',
                filter: ['**/*']
            },
            {
                from: 'frontend',
                to: 'frontend',
                filter: ['**/*']
            }
        ],
        win: {
            target: 'nsis',
            icon: 'electron/assets/icon.ico'
        },
        mac: {
            target: 'dmg',
            icon: 'electron/assets/icon.icns',
            category: 'public.app-category.productivity'
        },
        linux: {
            target: 'AppImage',
            icon: 'electron/assets/icon.png',
            category: 'Office'
        },
        nsis: {
            oneClick: false,
            allowToChangeInstallationDirectory: true
        }
    }, null, 2);
}
function generatePythonEnvSetupScript(projectPath) {
    return `const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs-extra');

async function setupPythonEnvironment() {
  console.log('Setting up Python environment for DreamFast...');
  
  const backendPath = path.join(__dirname, '..', 'backend');
  const requirementsPath = path.join(backendPath, 'config', 'requirements.txt');
  
  try {
    // Check if requirements.txt exists
    if (!await fs.pathExists(requirementsPath)) {
      throw new Error('requirements.txt not found');
    }
    
    console.log('Installing Python dependencies...');
    
    // Install Python dependencies
    const installProcess = spawn('pip3', ['install', '-r', requirementsPath], {
      cwd: backendPath,
      stdio: 'inherit'
    });
    
    installProcess.on('close', (code) => {
      if (code === 0) {
        console.log('Python dependencies installed successfully');
      } else {
        console.error(\`Failed to install Python dependencies. Exit code: \${code}\`);
      }
    });
    
  } catch (error) {
    console.error('Error setting up Python environment:', error);
  }
}

if (require.main === module) {
  setupPythonEnvironment();
}

module.exports = { setupPythonEnvironment };
`;
}
function generateDreamfastStartupScript(config) {
    return `const { spawn } = require('child_process');
const path = require('path');

function startDreamfast() {
  console.log('Starting DreamFast services...');
  
  const backendScript = path.join(__dirname, '..', 'backend', 'scripts', 'start_fullstack.py');
  
  // Start the full-stack DreamFast application
  const dreamfastProcess = spawn('python3', [backendScript], {
    cwd: path.join(__dirname, '..'),
    stdio: 'inherit'
  });
  
  dreamfastProcess.on('close', (code) => {
    console.log(\`DreamFast process exited with code \${code}\`);
  });
  
  return dreamfastProcess;
}

if (require.main === module) {
  startDreamfast();
}

module.exports = { startDreamfast };
`;
}
function generatePythonDepsInstaller(projectPath) {
    return `const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs-extra');

async function installPythonDependencies() {
  console.log('Installing Python dependencies for DreamFast...');
  
  const backendPath = path.join(__dirname, '..', 'backend');
  const requirementsPath = path.join(backendPath, 'config', 'requirements.txt');
  
  try {
    // Check if requirements.txt exists
    if (!await fs.pathExists(requirementsPath)) {
      throw new Error('requirements.txt not found');
    }
    
    console.log('Installing Python dependencies from requirements.txt...');
    
    return new Promise((resolve, reject) => {
      const installProcess = spawn('pip3', ['install', '-r', requirementsPath], {
        cwd: backendPath,
        stdio: 'pipe'
      });
      
      installProcess.stdout.on('data', (data) => {
        console.log(\`pip: \${data}\`);
      });
      
      installProcess.stderr.on('data', (data) => {
        console.error(\`pip error: \${data}\`);
      });
      
      installProcess.on('close', (code) => {
        if (code === 0) {
          console.log('Python dependencies installed successfully');
          resolve();
        } else {
          reject(new Error(\`pip install failed with code \${code}\`));
        }
      });
    });
    
  } catch (error) {
    console.error('Error installing Python dependencies:', error);
    throw error;
  }
}

if (require.main === module) {
  installPythonDependencies().catch(console.error);
}

module.exports = { installPythonDependencies };
`;
}
async function updateMainPackageJson(projectPath, config) {
    const packageJsonPath = path_1.default.join(projectPath, 'package.json');
    // Create package.json if it doesn't exist
    if (!await fs_extra_1.default.pathExists(packageJsonPath)) {
        await fs_extra_1.default.writeJson(packageJsonPath, {
            name: config.appName.toLowerCase(),
            version: config.version,
            description: `Desktop version of ${config.appName}`,
            main: 'electron/main.js',
            scripts: {},
            dependencies: {},
            devDependencies: {}
        }, { spaces: 2 });
    }
    const packageJson = await fs_extra_1.default.readJson(packageJsonPath);
    // Add electron scripts
    packageJson.scripts = {
        ...packageJson.scripts,
        'electron:dev': 'cd electron && npm start',
        'electron:build': 'cd electron && npm run build:all',
        'electron:build:win': 'cd electron && npm run build:win',
        'electron:build:mac': 'cd electron && npm run build:mac',
        'electron:build:linux': 'cd electron && npm run build:linux',
        'setup:python': 'cd electron && npm run setup-env',
        'install:python-deps': 'cd electron && npm run install-deps'
    };
    // Add electron dependencies
    packageJson.devDependencies = {
        ...packageJson.devDependencies,
        'electron': '^27.0.0',
        'electron-builder': '^24.6.4',
        'tree-kill': '^1.2.2',
        'portfinder': '^1.0.32',
        'fs-extra': '^11.1.1'
    };
    await fs_extra_1.default.writeJson(packageJsonPath, packageJson, { spaces: 2 });
}
//# sourceMappingURL=dreamfast-electron.js.map