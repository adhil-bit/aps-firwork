#!/bin/bash
# Starts a fake Cloudflare and the local server, then runs the 60 server checks. Needs Node 22 and Python 3.
# With "serve" as the argument it leaves both running: open http://127.0.0.1:8200/admin (setup code: test-code-123)
cd "$(dirname "$0")"; export CLOUDFLARE_API_BASE=http://127.0.0.1:5499 CLOUDFLARE_ACCOUNT_ID=0123456789abcdef0123456789abcdef CLOUDFLARE_API_TOKEN=test-token-test-token-123 ADMIN_SETUP_CODE=${CODE:-test-code-123}
node --no-warnings fake-cloudflare.js & A=$!; node local-server.js & B=$!; trap 'kill $A $B 2>/dev/null' EXIT; sleep 1.5
if [ "$1" = serve ]; then echo "Open http://127.0.0.1:8200/admin"; wait; else python3 api_test.py; fi
