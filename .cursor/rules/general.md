# General Development Rules

## Code Quality & Standards

### Python Standards
- Use type hints for all function parameters and return values
- Follow PEP 8 style guidelines
- Use black for code formatting (line length: 88)
- Use isort for import organization
- Use dataclasses or pydantic models for data structures
- Implement proper error handling with custom exceptions
- Use structured logging throughout the application

### JavaScript/TypeScript Standards
- Use ES6+ features and modern JavaScript patterns
- Implement proper error handling with try/catch blocks
- Use async/await for asynchronous operations
- Add JSDoc comments for complex functions
- Use proper module imports/exports
- Implement loading states for async operations

### CSS Standards
- Use CSS custom properties for theming
- Follow BEM methodology for class naming
- Implement mobile-first responsive design
- Use semantic HTML elements
- Ensure accessibility compliance (WCAG 2.1 AA)

## Security Guidelines
- Never commit secrets or API keys to version control
- Validate and sanitize all user inputs
- Use parameterized queries to prevent SQL injection
- Implement proper authentication and authorization
- Add security headers for XSS protection
- Implement rate limiting for API endpoints

## Testing Requirements
- Write unit tests for all business logic
- Implement integration tests for API endpoints
- Add end-to-end tests for critical user flows
- Maintain minimum 90% test coverage
- Use fixtures and mocks for external dependencies

## Documentation Standards
- Add docstrings to all Python functions and classes
- Document API endpoints with examples
- Keep README.md up to date
- Include inline comments for complex logic
- Document configuration options and environment variables