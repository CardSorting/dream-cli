"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateGitHubAction = generateGitHubAction;
const fs_extra_1 = __importDefault(require("fs-extra"));
const path_1 = __importDefault(require("path"));
async function generateGitHubAction(projectPath, appName) {
    const workflowsDir = path_1.default.join(projectPath, '.github', 'workflows');
    await fs_extra_1.default.ensureDir(workflowsDir);
    // Check if this is a DreamFast project
    const isDreamfast = await isDreamfastProject(projectPath);
    if (isDreamfast) {
        const workflowContent = generateDreamfastWorkflowYaml(appName);
        await fs_extra_1.default.writeFile(path_1.default.join(workflowsDir, 'build-dreamfast-desktop.yml'), workflowContent);
    }
    else {
        const workflowContent = generateWorkflowYaml(appName);
        await fs_extra_1.default.writeFile(path_1.default.join(workflowsDir, 'build-desktop.yml'), workflowContent);
    }
}
async function isDreamfastProject(projectPath) {
    try {
        const backendPath = path_1.default.join(projectPath, 'backend');
        const frontendPath = path_1.default.join(projectPath, 'frontend');
        const fastapiBackendPath = path_1.default.join(backendPath, 'src', 'fastapi_backend.py');
        return (await fs_extra_1.default.pathExists(backendPath) &&
            await fs_extra_1.default.pathExists(frontendPath) &&
            await fs_extra_1.default.pathExists(fastapiBackendPath));
    }
    catch {
        return false;
    }
}
function generateWorkflowYaml(appName) {
    return `name: Build Desktop App

on:
  push:
    tags:
      - 'v*'
  workflow_dispatch:

jobs:
  build:
    runs-on: \${{ matrix.os }}
    
    strategy:
      matrix:
        os: [macos-latest, windows-latest, ubuntu-latest]
        include:
          - os: macos-latest
            platform: mac
            artifact: dmg
          - os: windows-latest
            platform: win
            artifact: exe
          - os: ubuntu-latest
            platform: linux
            artifact: AppImage

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '18'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Build Next.js app
        run: npm run build

      - name: Install Electron dependencies
        run: |
          cd electron
          npm ci

      - name: Build Electron app
        run: |
          cd electron
          npm run build:\${{ matrix.platform }}

      - name: Upload artifacts
        uses: actions/upload-artifact@v4
        with:
          name: \${{ matrix.platform }}-build
          path: electron/dist-electron/

      - name: Deploy to update server
        if: github.event_name == 'push' && startsWith(github.ref, 'refs/tags/')
        run: |
          # This step would deploy to your update server
          # You'll need to implement this based on your server setup
          echo "Deploying \${{ matrix.platform }} build to update server..."
          echo "Version: \${{ github.ref_name }}"
          echo "Platform: \${{ matrix.platform }}"
          echo "Artifact: \${{ matrix.artifact }}"

      - name: Create Release
        if: github.event_name == 'push' && startsWith(github.ref, 'refs/tags/')
        uses: softprops/action-gh-release@v1
        with:
          files: |
            electron/dist-electron/*.dmg
            electron/dist-electron/*.exe
            electron/dist-electron/*.AppImage
            electron/dist-electron/*.deb
            electron/dist-electron/*.rpm
          draft: false
          prerelease: false
        env:
          GITHUB_TOKEN: \${{ secrets.GITHUB_TOKEN }}

  notify-update-server:
    needs: build
    runs-on: ubuntu-latest
    if: github.event_name == 'push' && startsWith(github.ref, 'refs/tags/')
    
    steps:
      - name: Notify update server
        run: |
          # Notify your update server about the new release
          curl -X POST "https://your-update-server.com/api/releases" \\
            -H "Content-Type: application/json" \\
            -H "Authorization: Bearer \${{ secrets.UPDATE_SERVER_TOKEN }}" \\
            -d '{
              "app": "${appName}",
              "version": "\${{ github.ref_name }}",
              "platforms": ["win", "mac", "linux"],
              "github_release_url": "\${{ github.server_url }}/\${{ github.repository }}/releases/tag/\${{ github.ref_name }}"
            }'
`;
}
function generateDreamfastWorkflowYaml(appName) {
    return `name: Build DreamFast Desktop App

on:
  push:
    tags:
      - 'v*'
  workflow_dispatch:

jobs:
  build:
    runs-on: \${{ matrix.os }}
    
    strategy:
      matrix:
        os: [macos-latest, windows-latest, ubuntu-latest]
        include:
          - os: macos-latest
            platform: mac
            artifact: dmg
          - os: windows-latest
            platform: win
            artifact: exe
          - os: ubuntu-latest
            platform: linux
            artifact: AppImage

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Setup Python
        uses: actions/setup-python@v4
        with:
          python-version: '3.10'

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '18'
          cache: 'npm'

      - name: Install Python dependencies
        run: |
          cd backend
          pip install -r config/requirements.txt

      - name: Install Node.js dependencies
        run: |
          cd frontend
          npm ci

      - name: Build React frontend
        run: |
          cd frontend
          npm run build

      - name: Install Electron dependencies
        run: |
          cd electron
          npm ci

      - name: Setup Python environment for Electron
        run: |
          cd electron
          npm run setup-env

      - name: Build Electron app
        run: |
          cd electron
          npm run build:\${{ matrix.platform }}

      - name: Upload artifacts
        uses: actions/upload-artifact@v4
        with:
          name: \${{ matrix.platform }}-build
          path: electron/dist-electron/

      - name: Deploy to update server
        if: github.event_name == 'push' && startsWith(github.ref, 'refs/tags/')
        run: |
          # This step would deploy to your update server
          echo "Deploying \${{ matrix.platform }} build to update server..."
          echo "Version: \${{ github.ref_name }}"
          echo "Platform: \${{ matrix.platform }}"
          echo "Artifact: \${{ matrix.artifact }}"

      - name: Create Release
        if: github.event_name == 'push' && startsWith(github.ref, 'refs/tags/')
        uses: softprops/action-gh-release@v1
        with:
          files: |
            electron/dist-electron/*.dmg
            electron/dist-electron/*.exe
            electron/dist-electron/*.AppImage
            electron/dist-electron/*.deb
            electron/dist-electron/*.rpm
          draft: false
          prerelease: false
        env:
          GITHUB_TOKEN: \${{ secrets.GITHUB_TOKEN }}

  notify-update-server:
    needs: build
    runs-on: ubuntu-latest
    if: github.event_name == 'push' && startsWith(github.ref, 'refs/tags/')
    
    steps:
      - name: Notify update server
        run: |
          # Notify your update server about the new release
          curl -X POST "https://your-update-server.com/api/releases" \\
            -H "Content-Type: application/json" \\
            -H "Authorization: Bearer \${{ secrets.UPDATE_SERVER_TOKEN }}" \\
            -d '{
              "app": "${appName}",
              "version": "\${{ github.ref_name }}",
              "platforms": ["win", "mac", "linux"],
              "github_release_url": "\${{ github.server_url }}/\${{ github.repository }}/releases/tag/\${{ github.ref_name }}"
            }'
`;
}
//# sourceMappingURL=github-action.js.map