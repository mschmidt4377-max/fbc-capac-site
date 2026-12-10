#!/bin/sh
# Run the same Semgrep scan as CI. Fails if Semgrep finds a problem.
# Rules skipped everywhere:
#   missing-integrity: Google Fonts CSS and the Cloudflare beacon change often, so a hash (SRI) would break them.
#   django-no-csrf-token: the contact form posts to Formspree, not Django.
exec semgrep scan --metrics=off --error \
  --config p/default --config p/javascript --config p/nodejs --config p/python \
  --config p/xss --config p/secrets --config p/github-actions \
  --exclude-rule html.security.audit.missing-integrity.missing-integrity \
  --exclude-rule python.django.security.django-no-csrf-token.django-no-csrf-token \
  "$@" .
