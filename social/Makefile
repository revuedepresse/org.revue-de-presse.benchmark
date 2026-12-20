SHELL:=/bin/bash
.ONESHELL:
.PHONY: install test typecheck help

include common.mk

PUBLISHERS := bluesky linkedin tiktok

install: check-node ## Install the whole social workspace once, then seed each publisher's .env.local
	@pnpm install
	@for p in $(PUBLISHERS); do $(MAKE) --no-print-directory -C $$p env; done

test: ## Run every package's unit tests
	@pnpm -r test:run

typecheck: ## Typecheck every package
	@pnpm -r typecheck

help: ## Show this help
	@grep -hE '^[a-z][a-z0-9-]*:.*##' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-14s\033[0m %s\n", $$1, $$2}'
