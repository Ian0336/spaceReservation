.PHONY: help run build test clean deps init-db

help: ## Show this help message
	@echo 'Usage: make [target]'
	@echo ''
	@echo 'Available targets:'
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "  %-15s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

deps: ## Download Go dependencies
	go mod download
	go mod tidy

run: ## Run the application
	go run main.go

build: ## Build the application binary
	go build -o bin/server main.go

test: ## Run tests
	go test -v ./...

clean: ## Clean build artifacts
	rm -rf bin/
	go clean

init-db: ## Initialize PostgreSQL database (requires psql)
	@echo "Creating database..."
	createdb space_reservation || echo "Database may already exist"
	@echo "Database ready. Run 'make run' to start the server."

dev: ## Run with air for hot reload (requires air)
	air

install-tools: ## Install development tools
	go install github.com/cosmtrek/air@latest

check: ## Check for linter issues
	go vet ./...
	go fmt ./...

.DEFAULT_GOAL := help

