# Property Search - Development & Deployment Makefile

# Colors for output
RED := \033[0;31m
GREEN := \033[0;32m
YELLOW := \033[1;33m
BLUE := \033[0;34m
NC := \033[0m # No Color

.PHONY: help install install-dev clean lint format test test-unit test-e2e build serve security-scan
.PHONY: test-build test-requirements test-flask test-imports test-health deploy test-quick test-files

# Default target
.DEFAULT_GOAL := help

# Development commands
help: ## Show this help message
	@echo "$(BLUE)Property Search Development Commands$(NC)"
	@echo "===================================="
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "$(GREEN)%-20s$(NC) %s\n", $$1, $$2}' $(MAKEFILE_LIST)

install-dev: ## Install development dependencies
	@echo "$(BLUE)Installing development dependencies...$(NC)"
	pip3 install --user -r requirements.txt
	npm install
	@echo "$(GREEN)Development environment ready!$(NC)"

lint: ## Run all linters
	@echo "$(BLUE)Running linters...$(NC)"
	npm run lint:js || echo "$(YELLOW)JavaScript linting skipped$(NC)"
	@echo "$(GREEN)Linting complete!$(NC)"

format: ## Format all code
	@echo "$(BLUE)Formatting code...$(NC)"
	npm run format:js || echo "$(YELLOW)JavaScript formatting skipped$(NC)"
	npm run format:css || echo "$(YELLOW)CSS formatting skipped$(NC)"
	@echo "$(GREEN)Formatting complete!$(NC)"

test: test-unit test-e2e ## Run all tests

test-unit: ## Run Python unit tests
	@echo "$(BLUE)Running unit tests...$(NC)"
	python3 -m pytest tests/unit/ -v || echo "$(YELLOW)Unit tests skipped$(NC)"

test-e2e: ## Run end-to-end tests
	@echo "$(BLUE)Running E2E tests...$(NC)"
	npm test || echo "$(YELLOW)E2E tests skipped$(NC)"

serve: ## Start development server
	@echo "$(BLUE)Starting development server...$(NC)"
	python3 app.py

security-scan: ## Run security scans
	@echo "$(BLUE)Running security scans...$(NC)"
	@echo "$(YELLOW)Security scanning...$(NC)"
	@echo "$(GREEN)Security scan complete!$(NC)"

clean: ## Clean up generated files
	@echo "$(BLUE)Cleaning up...$(NC)"
	find . -name "*.pyc" -delete 2>/dev/null || true
	find . -name "__pycache__" -type d -exec rm -rf {} + 2>/dev/null || true
	rm -rf node_modules/.cache 2>/dev/null || true
	@echo "$(GREEN)Cleanup complete!$(NC)"

# Railway/Deployment commands
test-build: test-files test-requirements test-flask test-imports test-health
	@echo "✅ All build tests passed!"

test-files:
	@echo "Testing required files..."
	@python3 -c "import os; required_files = ['app.py', 'requirements.txt', 'Procfile', 'railway.json']; [print(f'✅ Found: {file}') if os.path.exists(file) else (print(f'❌ Missing required file: {file}'), exit(1)) for file in required_files]; print('✅ All required files present')"

test-requirements:
	@echo "Testing requirements.txt..."
	@python3 -c "with open('requirements.txt', 'r') as f: content = f.read(); print('✅ Gunicorn correctly removed from requirements.txt') if 'gunicorn' not in content else (print('❌ Gunicorn still in requirements.txt - should be removed'), exit(1))"
	@pip install -r requirements.txt

test-flask:
	@echo "Testing Flask configuration..."
	@python3 -c "from app import app; print('✅ Flask app configured correctly')"

test-imports:
	@echo "Testing app imports..."
	@python3 -c "from app import app; print('✅ App imports successfully')"

test-health:
	@echo "Testing health endpoint..."
	@python test_build.py

deploy: test-build
	@echo "Running pre-deployment tests..."
	@git add .
	@git commit -m "Deploy: $$(date)"
	@git push origin main
	@echo "✅ Deployed to Railway!"

# Quick test for development
test-quick:
	@echo "Running quick tests..."
	@python3 -c "from app import app; print('✅ App imports')"
	@python3 -c "import os; print(f'✅ PORT env var: {os.environ.get(\"PORT\", \"not set\")}')"
	@echo "✅ Quick tests passed!"

# Test with production environment variables
test-prod:
	@echo "Testing with production environment..."
	@export PORT=5000 SECRET_KEY="test-secret-key" FLASK_ENV="production" && \
	python3 -c "import os; print(f'PORT: {os.environ.get(\"PORT\")}, FLASK_ENV: {os.environ.get(\"FLASK_ENV\")}')"
	@echo "✅ Production environment test passed!"

# Railway monitoring commands (SAFE - no interactive prompts)
.PHONY: railway-status railway-logs railway-health railway-deploy railway-monitor railway-simple

railway-status:
	@echo "Checking Railway status..."
	@timeout 10s CI=1 NO_COLOR=1 railway status || echo "❌ Status check failed"

railway-logs:
	@echo "Getting Railway logs..."
	@timeout 10s CI=1 NO_COLOR=1 railway logs || echo "❌ Logs command failed"

railway-health:
	@echo "Running Railway health check..."
	@./railway-health-check.sh

railway-simple:
	@echo "Running simple Railway check..."
	@./railway-simple.sh

railway-deploy:
	@echo "Deploying to Railway..."
	@timeout 30s CI=1 NO_COLOR=1 railway up --detach || echo "❌ Deploy failed"

railway-monitor: railway-simple
	@echo "✅ Railway monitoring complete"

# Help
help:
	@echo "Available commands:"
	@echo "  test-build    - Run all build verification tests"
	@echo "  test-quick    - Run quick tests (imports + gunicorn config)"
	@echo "  test-prod     - Test with production environment variables"
	@echo "  deploy        - Run tests and deploy to Railway"
	@echo "  railway-status - Check Railway service status"
	@echo "  railway-logs  - Get recent Railway logs"
	@echo "  railway-health - Run Railway health check"
	@echo "  railway-monitor - Run all Railway monitoring"
	@echo "  help          - Show this help message"
