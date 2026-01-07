# Installation

This guide will help you install all required dependencies and tools for the Arcade ECS project.

## Prerequisites

### Node.js and pnpm

- **Node.js**: Version 18 or higher
- **pnpm**: Version 10.27.0 or higher (specified in package.json)

#### Install Node.js

Download and install Node.js from [nodejs.org](https://nodejs.org/).

#### Install pnpm

```bash
npm install -g pnpm@10.27.0
```

Or using the standalone script:

```bash
curl -fsSL https://get.pnpm.io/install.sh | sh -
```

### Go

- **Go**: Version 1.21 or higher

#### Install Go

Download and install Go from [golang.org](https://golang.org/dl/).

Verify installation:

```bash
go version
```

## Install Project Dependencies

### Install All Dependencies

From the project root:

```bash
pnpm install
```

This will install dependencies for:
- Root workspace
- `apps/web` (React frontend)
- Any other packages in the monorepo

### Verify Installation

```bash
# Check pnpm version
pnpm --version

# Check Node.js version
node --version

# Check Go version
go version
```

## Next Steps

- [Setup](setup.md) - Configure your development environment
- [Development](development.md) - Learn how to run and develop the project

