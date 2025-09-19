#!/bin/sh

# Small script to grab the chain specification of a running node.

# Try WebSocket first, fallback to HTTP if SSL fails
echo '{"id":53,"jsonrpc":"2.0","method":"sync_state_genSyncSpec","params":[true]}' |
    websocat -n1 -B 99999999 wss://rpc.polkadot.io 2>/dev/null |
    jq .result > chain_spec.json

# If WebSocket fails, try HTTP
if [ ! -s chain_spec.json ]; then
    echo "WebSocket failed, trying HTTP..."
    curl -s -H "Content-Type: application/json" \
         -d '{"id":53,"jsonrpc":"2.0","method":"sync_state_genSyncSpec","params":[true]}' \
         https://rpc.polkadot.io | jq .result > chain_spec.json
fi