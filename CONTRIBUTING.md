# Contributing to SentinelLayer

Thank you for your interest in contributing to SentinelLayer! This document provides guidelines and instructions for contributing.

## Getting Started

1. **Fork the repository**
2. **Clone your fork:**
   ```bash
   git clone https://github.com/your-username/AI-FIREWALL.git
   cd AI-FIREWALL
   ```

3. **Install dependencies:**
   ```bash
   npm install
   ```

4. **Create a branch:**
   ```bash
   git checkout -b feature/your-feature-name
   ```

## Development Workflow

1. **Make your changes**
2. **Run tests:**
   ```bash
   npm test
   ```

3. **Check linting:**
   ```bash
   npm run lint
   ```

4. **Build to verify:**
   ```bash
   npm run build
   ```

5. **Commit your changes:**
   ```bash
   git commit -m "feat: add new feature"
   ```

6. **Push and create a PR:**
   ```bash
   git push origin feature/your-feature-name
   ```

## Code Style

- Follow TypeScript best practices
- Use meaningful variable and function names
- Add JSDoc comments for public functions
- Keep functions focused and small
- Write tests for new features

## Testing Guidelines

- Write unit tests for new scanners
- Add integration tests for new routes
- Include test cases for edge cases
- Ensure all tests pass before submitting PR

## Commit Messages

Follow conventional commits:
- `feat:` New feature
- `fix:` Bug fix
- `docs:` Documentation changes
- `test:` Test additions/changes
- `refactor:` Code refactoring
- `chore:` Maintenance tasks

## Pull Request Process

1. Update README.md if needed
2. Add tests for new functionality
3. Ensure all tests pass
4. Update documentation
5. Request review

## Security

- Never commit API keys or secrets
- Report security issues privately
- Follow security best practices in code

## Questions?

Open an issue for questions or discussions.

