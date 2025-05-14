SHELL := /bin/bash

MIGRATION_NAME ?=
ENV ?= development
TYPEORM_CMD = typeorm

prompt-name = @if [ -z "$(MIGRATION_NAME)" ]; then \
	read -p "Enter migration name: " name; \
	if [ -z "$$name" ]; then \
		echo "Migration name cannot be empty!"; exit 1; \
	else \
		$(MAKE) migration-generate MIGRATION_NAME=$$name; \
	fi; \
fi

.PHONY: help
help:
	@echo "Available commands:"
	@echo "  make migration-generate               - Generate a new migration"
	@echo "  make migration-run                    - Run pending migrations"
	@echo "  make migration-revert                 - Revert the last migration"
	@echo "  make migration-drop                   - Drop the entire database"
	@echo "  make migration-status                 - Show migration status"


.PHONY: migration-generate
migration-generate:
	$(prompt-name)
	npm run typeorm -- --dataSource=src/database/data-source.ts migration:generate ./src/database/migrations/$(MIGRATION_NAME)

.PHONY: migration-run
migration-run:
	npm run typeorm -- --dataSource=src/database/data-source.ts migration:run

.PHONY: migration-revert
migration-revert:
	npm run typeorm -- --dataSource=src/database/data-source.ts migration:revert

.PHONY: migration-drop
migration-drop:
	npm run typeorm -- --dataSource=src/database/data-source.ts schema:drop

.PHONY: migration-status
migration-status:
	npm run typeorm -- --dataSource=src/database/data-source.ts migration:show

