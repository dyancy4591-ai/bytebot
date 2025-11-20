# Contributing to Bytebot

Thank you for your interest in contributing to Bytebot! We're excited to welcome contributions from individuals and organizations alike. Whether you're fixing a bug, adding a feature, improving documentation, or translating content, your help makes Bytebot better for everyone.

## 🎉 Welcome Contributors

We especially welcome contributions from:
- Individual developers
- AI/ML companies and LLM providers (like BurnCloud and others)
- Organizations using Bytebot in production
- Documentation writers and translators
- UI/UX designers
- DevOps and infrastructure experts

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Setup](#development-setup)
- [Project Structure](#project-structure)
- [Development Workflow](#development-workflow)
- [Coding Standards](#coding-standards)
- [Testing](#testing)
- [Submitting Changes](#submitting-changes)
- [Community](#community)

## Code of Conduct

This project adheres to a Code of Conduct that all contributors are expected to follow. Please read [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) before contributing.

## Getting Started

### Before You Start

1. **Check existing issues**: Browse [open issues](https://github.com/bytebot-ai/bytebot/issues) to see if someone is already working on something similar
2. **Discuss major changes**: For significant features or architectural changes, open an issue first to discuss your approach
3. **Join our Discord**: Connect with the community on [Discord](https://discord.com/invite/d9ewZkWPTP) to ask questions and get feedback

### Types of Contributions

- **🐛 Bug Fixes**: Found a bug? Submit a fix!
- **✨ New Features**: Add new capabilities to Bytebot
- **📚 Documentation**: Improve guides, API docs, or code comments
- **🌐 Translations**: Help make Bytebot accessible in more languages
- **🎨 UI/UX Improvements**: Enhance the user interface and experience
- **🧪 Tests**: Add or improve test coverage
- **⚡ Performance**: Optimize code for better performance
- **🔧 Infrastructure**: Improve deployment, CI/CD, or development tools

## Development Setup

### Prerequisites

- **Node.js**: v18 or higher
- **Docker**: For running the desktop environment
- **Git**: For version control
- **pnpm** (recommended) or npm: Package manager

### Initial Setup

1. **Fork and clone the repository**:
   ```bash
   git clone https://github.com/YOUR_USERNAME/bytebot.git
   cd bytebot
   ```

2. **Install dependencies**:
   ```bash
   npm install
   # or
   pnpm install
   ```

3. **Set up environment variables**:
   ```bash
   # Copy example env file
   cp docker/.env.example docker/.env
   
   # Add your AI provider API key
   echo "ANTHROPIC_API_KEY=sk-ant-..." >> docker/.env
   # Or: OPENAI_API_KEY, GEMINI_API_KEY, etc.
   ```

4. **Start the development environment**:
   ```bash
   docker-compose -f docker/docker-compose.development.yml up -d
   ```

5. **Verify the setup**:
   - UI: http://localhost:9992
   - Agent API: http://localhost:9991
   - Desktop VNC: http://localhost:9990

## Project Structure

Bytebot is a monorepo with the following packages:

```
bytebot/
├── packages/
│   ├── bytebot-agent/       # Main AI agent service (NestJS)
│   ├── bytebot-agent-cc/    # Claude Computer Use integration
│   ├── bytebot-ui/          # Web interface (Next.js)
│   ├── bytebot-llm-proxy/   # LLM proxy service
│   ├── bytebotd/            # Desktop daemon
│   └── shared/              # Shared utilities and types
├── docker/                  # Docker configurations
├── helm/                    # Kubernetes Helm charts
└── docs/                    # Documentation
```

### Key Technologies

- **Frontend**: Next.js, React, TypeScript, Tailwind CSS
- **Backend**: NestJS, TypeScript
- **Desktop**: Ubuntu 22.04, XFCE, noVNC
- **AI**: Anthropic Claude, OpenAI GPT, Google Gemini (via LiteLLM)
- **Deployment**: Docker, Kubernetes

## Development Workflow

### Creating a Branch

Use descriptive branch names:
```bash
git checkout -b feature/add-new-llm-provider
git checkout -b fix/desktop-screenshot-issue
git checkout -b docs/improve-api-reference
```

### Making Changes

1. **Write clean, readable code**: Follow the existing code style
2. **Add tests**: Include unit tests for new functionality
3. **Update documentation**: Keep docs in sync with code changes
4. **Test locally**: Ensure everything works before submitting

### Running Tests

```bash
# Run all tests
npm test

# Run tests for a specific package
npm test --workspace=packages/bytebot-agent

# Run tests in watch mode
npm test -- --watch
```

### Building

```bash
# Build all packages
npm run build

# Build a specific package
npm run build --workspace=packages/bytebot-ui
```

### Linting and Formatting

```bash
# Run linter
npm run lint

# Fix linting issues
npm run lint:fix

# Format code
npm run format
```

## Coding Standards

### TypeScript

- Use TypeScript for all new code
- Enable strict mode
- Define proper types (avoid `any`)
- Use interfaces for object shapes
- Document complex types with JSDoc comments

### Code Style

- **Indentation**: 2 spaces
- **Quotes**: Single quotes for strings
- **Semicolons**: Use semicolons
- **Naming**:
  - `camelCase` for variables and functions
  - `PascalCase` for classes and types
  - `UPPER_SNAKE_CASE` for constants
  - Descriptive names over abbreviations

### Best Practices

- **Keep functions small**: One responsibility per function
- **Avoid deep nesting**: Use early returns
- **Error handling**: Always handle errors gracefully
- **Logging**: Use appropriate log levels (debug, info, warn, error)
- **Comments**: Explain "why", not "what"
- **Security**: Never commit secrets or API keys

### React/Next.js Specific

- Use functional components with hooks
- Implement proper error boundaries
- Optimize re-renders with `useMemo` and `useCallback`
- Use Next.js Image component for images
- Follow accessibility best practices (ARIA labels, semantic HTML)

### NestJS Specific

- Use dependency injection
- Implement proper DTOs for validation
- Use decorators appropriately
- Follow module-based architecture
- Implement proper exception filters

## Testing

### Test Coverage

We aim for high test coverage. Please include tests for:
- New features
- Bug fixes
- Edge cases
- Error handling

### Types of Tests

1. **Unit Tests**: Test individual functions/components
2. **Integration Tests**: Test interactions between modules
3. **E2E Tests**: Test complete user workflows
4. **API Tests**: Test API endpoints

### Writing Tests

```typescript
// Example unit test
describe('TaskService', () => {
  it('should create a new task', async () => {
    const task = await taskService.create({
      description: 'Test task'
    });
    expect(task).toBeDefined();
    expect(task.description).toBe('Test task');
  });
});
```

## Submitting Changes

### Pull Request Process

1. **Update your fork**:
   ```bash
   git fetch upstream
   git rebase upstream/main
   ```

2. **Push your changes**:
   ```bash
   git push origin feature/your-feature-name
   ```

3. **Create a Pull Request**:
   - Go to the [Bytebot repository](https://github.com/bytebot-ai/bytebot)
   - Click "New Pull Request"
   - Select your fork and branch
   - Fill out the PR template completely

### PR Guidelines

- **Title**: Clear, concise description of changes
- **Description**: Explain what, why, and how
- **Link issues**: Reference related issues (e.g., "Fixes #133")
- **Screenshots**: Include for UI changes
- **Tests**: Ensure all tests pass
- **Documentation**: Update relevant docs
- **Changelog**: Add entry if applicable

### PR Checklist

Before submitting, ensure:
- [ ] Code follows project style guidelines
- [ ] Tests pass locally
- [ ] New tests added for new functionality
- [ ] Documentation updated
- [ ] No console errors or warnings
- [ ] Commits are clean and well-described
- [ ] PR description is complete

### Review Process

1. **Automated checks**: CI/CD will run tests and linting
2. **Code review**: Maintainers will review your code
3. **Feedback**: Address any requested changes
4. **Approval**: Once approved, your PR will be merged
5. **Recognition**: You'll be added to our contributors list!

### After Your PR is Merged

- Delete your feature branch
- Update your fork
- Celebrate! 🎉

## Community

### Getting Help

- **Discord**: [Join our community](https://discord.com/invite/d9ewZkWPTP)
- **GitHub Issues**: [Ask questions](https://github.com/bytebot-ai/bytebot/issues)
- **Documentation**: [Read the docs](https://docs.bytebot.ai)

### Staying Updated

- Watch the repository for updates
- Follow [@bytebot_ai](https://x.com/bytebot_ai) on Twitter/X
- Join discussions in GitHub Discussions

### Recognition

We value all contributions! Contributors are:
- Listed in our README
- Mentioned in release notes
- Invited to our contributors channel on Discord
- Eligible for special contributor badges

## Special Notes for Organizations

If you're contributing on behalf of an organization (like BurnCloud or other LLM providers):

1. **Contributor License Agreement**: By submitting a PR, you agree that your contributions will be licensed under Apache 2.0
2. **Attribution**: You can add your organization to the contributors section
3. **Integration**: For LLM provider integrations, please coordinate with maintainers
4. **Support**: We're happy to provide guidance for larger contributions

## Questions?

Don't hesitate to ask! We're here to help:
- Open an issue with the "question" label
- Ask in our Discord #contributors channel
- Email: hello@bytebot.ai

Thank you for contributing to Bytebot! Together, we're building the future of AI desktop agents. 🚀
