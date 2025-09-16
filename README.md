# Dream CLI

A private internal CLI tool for converting Next.js applications to desktop applications with self-hosted update management.

## 🎯 What This Tool Does

Dream CLI transforms your Next.js web applications into native desktop applications and provides a complete local update system. Unlike cloud-based solutions, everything runs on your own infrastructure with full control over your releases.

## ✨ Key Features

- 🚀 **Next.js to Desktop Conversion**: Automatically wrap your Next.js apps with Electron
- 🔄 **Self-Hosted Update Server**: Run your own update server for managing app releases
- 📦 **Multi-Platform Support**: Build for Windows (.exe), macOS (.dmg), and Linux (.deb, .AppImage)
- 🏠 **100% Local**: No external dependencies, API keys, or cloud services required
- 🔧 **Simple Release Management**: Easy versioning and release distribution
- 📊 **Local Monitoring**: Track all your apps and releases locally
- 🛡️ **Private & Secure**: Your data never leaves your environment

## 🚀 Installation

### From Source (Recommended for Internal Use)

```bash
# Clone the repository
git clone <repository-url>
cd dream-cli

# Install dependencies
npm install

# Build the project
npm run build

# Link globally for system-wide access
npm link
```

### Verify Installation

```bash
dream-cli --version
dream-cli --help
```

## 📖 Complete Usage Guide

### Step 1: Convert Your Next.js App to Desktop

First, convert your existing Next.js application into a desktop app:

```bash
# Basic conversion
dream-cli convert --path ./my-nextjs-app --name "My Desktop App"

# With custom version
dream-cli convert --path ./my-nextjs-app --name "My Desktop App" --version "2.0.0"

# Skip git integration (if you don't want automatic git setup)
dream-cli convert --path ./my-nextjs-app --name "My Desktop App" --no-git

# Skip GitHub Action generation
dream-cli convert --path ./my-nextjs-app --name "My Desktop App" --no-github-action
```

**What this does:**
- Creates an Electron wrapper around your Next.js app
- Sets up automatic update checking
- Generates GitHub Actions for automated builds
- Configures port management and process cleanup

### Step 2: Start Your Local Update Server

Run your own update server to manage app releases:

```bash
# Start server with default settings (port 3001, ./releases directory)
dream-cli server

# Custom port and directory
dream-cli server --port 8080 --directory ./my-releases

# The server will show:
# 🚀 Update server running on http://localhost:3001
# 📁 Serving apps from: ./releases
# 🌐 Admin panel: http://localhost:3001/admin
```

**Keep this running** - this is your update server that desktop apps will check for updates.

### Step 3: Add Releases to Your Server

Once you've built your desktop app (using the generated GitHub Action or manually), add it to your update server:

```bash
# Add a Windows release
dream-cli release --file ./dist/MyApp-Setup-1.0.0.exe --name "My Desktop App" --version "1.0.0"

# Add a macOS release
dream-cli release --file ./dist/MyApp-1.0.0.dmg --name "My Desktop App" --version "1.0.0"

# Add with release notes
dream-cli release --file ./dist/MyApp-1.0.0.exe --name "My Desktop App" --version "1.0.0" --notes "Fixed critical bug in user authentication"

# Specify custom releases directory
dream-cli release --file ./dist/MyApp-1.0.0.exe --name "My Desktop App" --version "1.0.0" --directory ./my-releases
```

**What this does:**
- Copies your app file to the releases directory
- Creates metadata for version tracking
- Makes the release available through your update server

### Step 4: Manage Your Releases

View and manage all your apps and releases:

```bash
# List all apps and releases
dream-cli list

# List from custom directory
dream-cli list --directory ./my-releases
```

**Output example:**
```
📱 Available Apps:

   My Desktop App (1.0.0)
   Platforms: win, mac
   Total versions: 3
   Last updated: 12/15/2024
   Recent versions:
     • v1.0.0 (win)
     • v0.9.0 (win)
     • v0.8.0 (mac)
```

## 🔧 Command Reference

### `convert [options]`

Converts a Next.js application into a desktop application with Electron wrapper.

**Options:**
- `-p, --path <path>`: Path to the Next.js project (default: current directory)
- `-n, --name <name>`: Name of the desktop app (required)
- `-v, --version <version>`: Version of the desktop app (default: 1.0.0)
- `--no-git`: Skip git integration setup
- `--no-github-action`: Skip GitHub Action generation

**Examples:**
```bash
# Convert current directory
dream-cli convert --name "My App"

# Convert specific project
dream-cli convert --path ./my-nextjs-app --name "My App" --version "2.0.0"

# Convert without git setup
dream-cli convert --path ./my-app --name "My App" --no-git
```

### `server [options]`

Starts a local update server for managing and distributing app releases.

**Options:**
- `-p, --port <port>`: Port to run the server on (default: 3001)
- `-d, --directory <dir>`: Directory to store app releases (default: ./releases)

**Examples:**
```bash
# Start with defaults
dream-cli server

# Custom port and directory
dream-cli server --port 8080 --directory ./my-releases
```

**Server Features:**
- REST API for update checking
- Web admin panel at `/admin`
- Static file serving for app downloads
- CORS enabled for cross-origin requests

### `release [options]`

Adds a new release to your local update server.

**Options:**
- `-f, --file <file>`: Path to the built app file (.exe, .dmg, .deb, .AppImage)
- `-n, --name <name>`: Name of the app (required)
- `-v, --version <version>`: Version of the app (required)
- `-p, --platform <platform>`: Platform (win, mac, linux) - auto-detected if not specified
- `-d, --directory <dir>`: Releases directory (default: ./releases)
- `--notes <notes>`: Release notes for this version

**Examples:**
```bash
# Add Windows release
dream-cli release --file ./dist/MyApp-Setup-1.0.0.exe --name "My App" --version "1.0.0"

# Add with release notes
dream-cli release --file ./dist/MyApp-1.0.0.dmg --name "My App" --version "1.0.0" --notes "Bug fixes and improvements"

# Specify platform manually
dream-cli release --file ./dist/MyApp-1.0.0.AppImage --name "My App" --version "1.0.0" --platform linux
```

### `list [options]`

Lists all apps and releases in your local server.

**Options:**
- `-d, --directory <dir>`: Releases directory (default: ./releases)

**Examples:**
```bash
# List all apps
dream-cli list

# List from custom directory
dream-cli list --directory ./my-releases
```

## 🏗️ Typical Workflow

Here's a complete example of how to use Dream CLI for a typical project:

### 1. Initial Setup
```bash
# Convert your Next.js app
dream-cli convert --path ./my-web-app --name "My Web App" --version "1.0.0"

# This creates:
# - Electron wrapper
# - GitHub Actions for building
# - Update checking configuration
```

### 2. Build and Release
```bash
# Start your update server
dream-cli server --port 3001

# After building your app (via GitHub Actions or manually), add releases:
dream-cli release --file ./dist/MyWebApp-Setup-1.0.0.exe --name "My Web App" --version "1.0.0"
dream-cli release --file ./dist/MyWebApp-1.0.0.dmg --name "My Web App" --version "1.0.0"
```

### 3. Update Management
```bash
# Check what you have
dream-cli list

# Add a new version
dream-cli release --file ./dist/MyWebApp-Setup-1.1.0.exe --name "My Web App" --version "1.1.0" --notes "Added dark mode"
```

## ⚙️ Configuration

### Config File

The CLI stores configuration in `~/.dream-cli/config.json`:

```json
{
  "defaultReleasesDir": "./releases",
  "defaultServerPort": 3001,
  "defaultAppName": "my-app",
  "defaultPlatform": "win"
}
```

### Environment Variables

You can override config values with environment variables:
```bash
export DREAM_CLI_RELEASES_DIR="/path/to/releases"
export DREAM_CLI_SERVER_PORT="8080"
```

## 🌐 Update Server API

Your local update server provides a REST API that your desktop apps use to check for updates:

### API Endpoints

- `GET /api/apps` - List all available apps
- `GET /api/apps/:appName` - Get specific app details
- `GET /api/apps/:appName/latest?platform=win` - Get latest release for platform
- `GET /api/apps/:appName/updates/:currentVersion?platform=win` - Check for updates
- `GET /admin` - Web admin interface for managing releases

### Example API Usage

```bash
# Check for updates (your desktop app will do this automatically)
curl "http://localhost:3001/api/apps/MyWebApp/updates/1.0.0?platform=win"

# Get latest release
curl "http://localhost:3001/api/apps/MyWebApp/latest?platform=win"
```

### Supported Platforms

- **Windows**: `.exe` files
- **macOS**: `.dmg` files  
- **Linux**: `.deb` and `.AppImage` files

### File Management

- All releases are stored locally in your specified directory
- No file size limits (limited only by your disk space)
- Automatic platform detection from file extensions
- Files are organized by app name and version

## 🚨 Important Notes

### Desktop App Update Configuration

When you run `dream-cli convert`, it configures your desktop app to check for updates at:
```
http://localhost:3001/api/apps/{appName}/latest?platform={platform}
```

**Make sure your update server is running** when users have your desktop app installed, or they won't receive updates.

### File Organization

Your releases directory will be organized like this:
```
./releases/
├── MyApp/
│   ├── metadata.json
│   └── releases/
│       ├── 1.0.0/
│       │   ├── MyApp-Setup-1.0.0.exe
│       │   └── metadata.json
│       └── 1.1.0/
│           ├── MyApp-Setup-1.1.0.exe
│           └── metadata.json
└── AnotherApp/
    └── releases/
        └── 2.0.0/
            └── AnotherApp-2.0.0.dmg
```

### Security Considerations

- The update server runs on your local network
- No authentication is required (by design for internal use)
- Files are served as static content
- Consider firewall rules if exposing to external networks

## 🛠️ Development

### Prerequisites

- Node.js 16.0.0 or higher
- TypeScript 5.3.2 or higher

### Setup

```bash
git clone <repository-url>
cd dream-cli
npm install
```

### Build

```bash
npm run build
```

### Development Mode

```bash
npm run dev
```

### Testing

```bash
npm test
```

### Linting

```bash
npm run lint
```

## 📁 Project Structure

```
src/
├── commands/            # CLI commands
│   ├── convert.ts       # Convert Next.js to desktop
│   ├── release.ts       # Add releases to server
│   ├── list.ts          # List apps and releases
│   └── update-server.ts # Start local server
├── generators/          # Code generators
│   ├── electron.ts      # Electron wrapper generation
│   └── github-action.ts # GitHub Actions for building
├── update-server/       # Local update server
│   ├── app-manager.ts   # App metadata management
│   ├── release-manager.ts # Release management
│   └── server.ts        # Express server
├── utils/               # Utilities
│   ├── config.ts        # Configuration management
│   ├── git.ts           # Git integration
│   ├── port-manager.ts  # Port management
│   └── validate.ts      # Project validation
└── cli.ts              # Main CLI entry point
```

## 🤝 Contributing

This is a private internal tool. For internal development:

1. Create a feature branch: `git checkout -b feature-name`
2. Make your changes
3. Add tests if applicable
4. Commit your changes: `git commit -am 'Add feature'`
5. Push to the branch: `git push origin feature-name`
6. Submit a pull request

## 📄 License

UNLICENSED - Internal use only.

## 📋 Changelog

### v1.0.0
- **BREAKING**: Removed all webapp API dependencies
- **NEW**: Self-hosted update server
- **NEW**: Local release management
- **NEW**: `release` command for adding app releases
- **NEW**: `list` command for viewing apps and releases
- **NEW**: `server` command for running local update server
- **IMPROVED**: `convert` command with better Electron integration
- **REMOVED**: `publish`, `login`, `status`, `job-status`, `config` commands
- **REMOVED**: Cloud upload system and API client
