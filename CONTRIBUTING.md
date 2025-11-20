# Contributing to Bytebot

Thank you for your interest in contributing to Bytebot! We welcome contributions from individuals and organizations alike. Whether you're fixing bugs, adding features, improving documentation, or suggesting enhancements, your help is appreciated.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [How Can I Contribute?](#how-can-i-contribute)
- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Coding Standards](#coding-standards)
- [Submitting Changes](#submitting-changes)
- [Community](#community)

## Code of Conduct

This project and everyone participating in it is governed by our [Code of Conduct](CODE_OF_CONDUCT.md). By participating, you are expected to uphold this code. Please report unacceptable behavior to the project maintainers.

## How Can I Contribute?

### Reporting Bugs

Before creating bug reports, please check existing issues to avoid duplicates. When creating a bug report, include as many details as possible:

- Use a clear and descriptive title
- Describe the exact steps to reproduce the problem
- Provide specific examples to demonstrate the steps
- Describe the behavior you observed and what you expected
- Include screenshots if applicable
- Note your environment (OS, Node version, Docker version, etc.)

### Suggesting Enhancements

Enhancement suggestions are tracked as GitHub issues. When creating an enhancement suggestion:

- Use a clear and descriptive title
- Provide a detailed description of the proposed feature
- Explain why this enhancement would be useful
- List any similar features in other projects if applicable

### Pull Requests

We actively welcome your pull requests:

1. Fork the repo and create your branch from `main`
2. If you've added code that should be tested, add tests
3. If you've changed APIs, update the documentation
4. Ensure the test suite passes
5. Make sure your code follows the existing style
6. Issue that pull request!

## Getting Started

### Prerequisites

- Node.js 18+ and npm/yarn
- Docker and Docker Compose (for full stack development)
- Git

### Setting Up Your Development Environment

1. **Fork and Clone the Repository**

   ```bash
   git clone https://github.com/YOUR_USERNAME/bytebot.git
   cd bytebot
   ```

2. **Install Dependencies**

   ```bash
   # Install dependencies for all packages
   npm install
   # or
   yarn install
   ```

3. **Set Up Environment Variables**

   Create a `.env` file in the `docker/` directory:

   ```bash
   # Choose your AI provider
   ANTHROPIC_API_KEY=sk-ant-...
   # Or: OPENAI_API_KEY=sk-...
   # Or: GEMINI_API_KEY=...
   ```

4. **Start the Development Environment**

   ```bash
   # Start all services with Docker Compose
   docker-compose -f docker/docker-compose.yml up -d
   ```

5. **Access the Application**

   - UI: http://localhost:9992
   - Agent API: http://localhost:9991
   - Desktop API: http://localhost:9990

### Project Structure

```
bytebot/
├── packages/
│   ├── bytebot-agent/       # Main AI agent service (NestJS)
│   ├── bytebot-agent-cc/    # Claude Code agent variant
│   ├── bytebot-ui/          # Web UI (Next.js)
│   ├── bytebot-llm-proxy/   # LLM proxy service
│   ├── bytebotd/            # Desktop control daemon
│   └── shared/              # Shared utilities and types
├── docker/                  # Docker configurations
├── helm/                    # Kubernetes Helm charts
└── docs/                    # Documentation
```

## Development Workflow

### Working on a Package

Each package in the monorepo can be developed independently:

```bash
# Navigate to the package
cd packages/bytebot-agent

# Install dependencies
npm install

# Run in development mode
npm run dev

# Run tests
npm test

# Build
npm run build
```

### Running Tests

```bash
# Run all tests
npm test

# Run tests for a specific package
cd packages/bytebot-agent
npm test

# Run tests in watch mode
npm test -- --watch
```

### Building the Project

```bash
# Build all packages
npm run build

# Build a specific package
cd packages/bytebot-ui
npm run build
```

### Docker Development

```bash
# Rebuild a specific service
docker-compose -f docker/docker-compose.yml build bytebot-agent

# View logs
docker-compose -f docker/docker-compose.yml logs -f bytebot-agent

# Restart a service
docker-compose -f docker/docker-compose.yml restart bytebot-agent
```

## Coding Standards

### TypeScript/JavaScript

- Use TypeScript for all new code
- Follow the existing code style (we use Prettier for formatting)
- Use meaningful variable and function names
- Add JSDoc comments for public APIs
- Prefer `const` over `let`, avoid `var`
- Use async/await over raw promises

### Code Style

We use automated tools to maintain code quality:

```bash
# Format code with Prettier
npm run format

# Lint code with ESLint
npm run lint

# Fix linting issues automatically
npm run lint:fix
```

### Commit Messages

Write clear, concise commit messages:

- Use the present tense ("Add feature" not "Added feature")
- Use the imperative mood ("Move cursor to..." not "Moves cursor to...")
- Limit the first line to 72 characters or less
- Reference issues and pull requests liberally after the first line

Example:
```
Add support for custom AI providers

- Implement provider interface
- Add configuration options
- Update documentation

Fixes #123
```

## Submitting Changes

### Before Submitting a Pull Request

1. **Update your fork** with the latest changes from upstream:
   ```bash
   git remote add upstream https://github.com/bytebot-ai/bytebot.git
   git fetch upstream
   git rebase upstream/main
   ```

2. **Run the full test suite**:
   ```bash
   npm test
   ```

3. **Ensure code quality**:
   ```bash
   npm run lint
   npm run format
   ```

4. **Update documentation** if you've changed APIs or added features

5. **Add tests** for new functionality

### Creating a Pull Request

1. Push your changes to your fork:
   ```bash
   git push origin your-branch-name
   ```

2. Go to the [Bytebot repository](https://github.com/bytebot-ai/bytebot) and create a pull request

3. Fill out the pull request template completely

4. Link any related issues (e.g., "Fixes #123")

5. Wait for review and address any feedback

### Pull Request Review Process

- Maintainers will review your PR as soon as possible
- You may be asked to make changes or provide clarification
- Once approved, a maintainer will merge your PR
- Your contribution will be included in the next release!

## Corporate Contributions

We welcome contributions from companies and organizations! If you're contributing on behalf of your company:

1. Ensure you have the authority to contribute code under the Apache 2.0 license
2. Consider adding your company to our list of contributors
3. Feel free to mention your company in your PR description
4. Join our [Discord](https://discord.com/invite/d9ewZkWPTP) to discuss larger initiatives

## Community

- **Discord**: Join our [Discord server](https://discord.com/invite/d9ewZkWPTP) for discussions and support
- **GitHub Issues**: Use [GitHub Issues](https://github.com/bytebot-ai/bytebot/issues) for bug reports and feature requests
- **Documentation**: Check our [documentation](https://docs.bytebot.ai) for guides and API references
- **Twitter**: Follow us [@bytebot_ai](https://x.com/bytebot_ai) for updates

## Questions?

If you have questions about contributing, feel free to:

- Open a [GitHub Discussion](https://github.com/bytebot-ai/bytebot/discussions)
- Ask in our [Discord server](https://discord.com/invite/d9ewZkWPTP)
- Open an issue with the "question" label

Thank you for contributing to Bytebot! 🚀
