# Shared by every publisher's Makefile and by social/Makefile.

.PHONY: check-node

check-node: ## Verify the Node major this workspace needs
	@# `pnpm env use --global` only works when pnpm was installed via the
	@# standalone script; brew/npm/corepack installs reject it. Verify Node
	@# >=24 directly instead so any install method works.
	@node_major=$$(node -v 2>/dev/null | sed -E 's/^v([0-9]+).*/\1/'); \
	 if [ -z "$$node_major" ] || [ "$$node_major" -lt 24 ]; then \
	   echo "✗ Node >=24 required (current: $$(node -v 2>/dev/null || echo 'not installed'))" >&2; \
	   exit 1; \
	 fi
	@which node && node --version
