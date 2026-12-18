#!/bin/bash
# usage: cx.sh TOOL_SLUG '<json arguments>'
curl -s --max-time 120 -X POST "https://backend.composio.dev/api/v3/tools/execute/$1" \
  -H 'Content-Type: application/json' \
  -d "{\"connected_account_id\":\"ca_0EiwNdst2pi9\",\"user_id\":\"fitmitler\",\"arguments\":$2}"
