# Dream CLI

A private internal CLI tool for converting Next.js applications to desktop applications with local update management.

## Features

- 🚀 **Convert Next.js to Desktop**: Transform your Next.js web apps into native desktop applications
- 🔄 **Local Update Server**: Run your own update server for managing app releases
- 📦 **Multi-Platform**: Support for Windows, macOS, and Linux
- 🏠 **Self-Hosted**: No external dependencies, everything runs locally
- 🔧 **Simple Management**: Easy release management and versioning
- 📊 **Local Monitoring**: Track releases and versions locally

## Installation

### From Source

```bash
git clone <repository-url>
cd dream-cli
npm install
npm run build
npm link
```

### Global Installation

```bash
npm install -g dream-cli
```

## Quick Start

### 1. Convert Next.js App

```bash
dream-cli convert --path ./my-nextjs-app --name "My Desktop App"
```

### 2. Start Local Update Server

```bash
dream-cli server --port 3001 --directory ./releases
```

### 3. Add a Release

```bash
dream-cli release --file ./dist/app.exe --name "My Desktop App" --version "1.0.0"
```

### 4. List Your Apps

```bash
dream-cli list --directory ./releases
```

## Commands

### `convert [options]`

Convert a Next.js app to a desktop application.

**Options:**
- `-p, --path <path>`: Path to the Next.js project (default: current directory)
- `-n, --name <name>`: Name of the desktop app
- `-v, --version <version>`: Version of the desktop app (default: 1.0.0)
- `--no-git`: Skip git integration
- `--no-github-action`: Skip GitHub Action setup

**Example:**
```bash
dream-cli convert --path ./my-app --name "My App" --version "2.0.0"
```

### `server [options]`

Start local update server for managing app releases.

**Options:**
- `-p, --port <port>`: Port to run the server on (default: 3001)
- `-d, --directory <dir>`: Directory to store app releases (default: ./releases)

**Example:**
```bash
dream-cli server --port 3001 --directory ./releases
```

### `release [options]`

Add a new release to your local update server.

**Options:**
- `-f, --file <file>`: Path to the built app file (.exe, .dmg, .deb)
- `-n, --name <name>`: Name of the app
- `-v, --version <version>`: Version of the app
- `-p, --platform <platform>`: Platform (win, mac, linux)
- `-d, --directory <dir>`: Releases directory (default: ./releases)
- `--notes <notes>`: Release notes for this version

**Example:**
```bash
dream-cli release --file ./dist/app.exe --name "My App" --version "1.0.0" --notes "Initial release"
```

### `list [options]`

List all apps and releases in your local server.

**Options:**
- `-d, --directory <dir>`: Releases directory (default: ./releases)

**Example:**
```bash
dream-cli list --directory ./releases
```

## Configuration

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

## Local Update Server

The built-in update server provides a REST API for managing app releases:

- `GET /api/apps` - List all apps
- `GET /api/apps/:appName` - Get app details
- `GET /api/apps/:appName/latest?platform=win` - Get latest release
- `GET /api/apps/:appName/updates/:currentVersion?platform=win` - Check for updates
- `GET /admin` - Web admin interface

### Supported Platforms

- **Windows**: `.exe` files
- **macOS**: `.dmg` files  
- **Linux**: `.deb` and `.AppImage` files

### File Management

- All releases are stored locally in your specified directory
- No file size limits (limited only by your disk space)
- Automatic platform detection from file extensions

## Development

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

## Project Structure

```
src/
├── commands/            # CLI commands
│   ├── convert.ts
│   ├── release.ts
│   ├── list.ts
│   └── update-server.ts
├── generators/          # Code generators
│   ├── electron.ts
│   └── github-action.ts
├── update-server/       # Local update server
│   ├── app-manager.ts
│   ├── release-manager.ts
│   └── server.ts
├── utils/               # Utilities
│   ├── config.ts
│   ├── git.ts
│   ├── port-manager.ts
│   └── validate.ts
└── cli.ts              # Main CLI entry point
```

## Contributing

This is a private internal tool. For internal development:

1. Create a feature branch: `git checkout -b feature-name`
2. Make your changes
3. Add tests if applicable
4. Commit your changes: `git commit -am 'Add feature'`
5. Push to the branch: `git push origin feature-name`
6. Submit a pull request

## License

UNLICENSED - Internal use only.

## Changelog

### v1.0.0
- Initial release
- Next.js to desktop conversion
- Local update server
- Multi-platform support
- Self-hosted release management
