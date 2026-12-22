.DEFAULT_GOAL := help

help: ## Show this help
	@grep -hE '^[a-z-]+:.*?## ' $(MAKEFILE_LIST) | awk -F':.*?## ' '{printf "  %-16s %s\n", $$1, $$2}'

install: ## Install dependencies
	@pnpm install

bootstrap: ## Authorize the Threads app in a browser, once
	@pnpm --silent bootstrap

bootstrap-url: ## Print the authorize URL without opening a browser
	@pnpm --silent bootstrap:url

bootstrap-complete: ## Finish an authorization started elsewhere: CALLBACK="<url>"
	@pnpm --silent bootstrap -- --complete "$(CALLBACK)"

test-calls: ## Exercise all three Threads permissions App Review asks for
	@pnpm --silent test-calls -- $(if $(VIDEO_URL),--video-url "$(VIDEO_URL)") $(if $(TEXT),--text "$(TEXT)") $(if $(KEEP),--keep)

test-call: ## Publish a text post: the one API call Meta wants before App Review
	@PUBLISH_MODE=live pnpm --silent publish -- --text-only --text "$(TEXT)"

publish-dry: ## Check a video URL is reachable, create nothing
	@pnpm --silent publish:dry -- --video-url "$(VIDEO_URL)" --text "$(TEXT)"

publish: ## Publish a video. This posts publicly.
	@PUBLISH_MODE=live pnpm --silent publish -- --video-url "$(VIDEO_URL)" --text "$(TEXT)"

record: ## Capture the App Review screencast (name=authorization|publish|full)
	@bin/record-clip.sh $(or $(NAME),full) $(or $(SECONDS),240)

prepare: ## Transcode a capture made elsewhere: make prepare FROM=~/Desktop/clip.mov
	@bin/record-clip.sh $(or $(NAME),full) --from "$(FROM)"

check: ## Typecheck and run the tests
	@pnpm --silent typecheck && pnpm --silent test:run

.PHONY: help install bootstrap bootstrap-url bootstrap-complete test-calls test-call publish-dry publish record prepare check
