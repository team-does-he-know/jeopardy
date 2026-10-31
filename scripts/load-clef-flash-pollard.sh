#!/usr/bin/env bash
set -e

API_URL="http://localhost:1234/api/v1/models/load"

MODEL_ID="clef-flash-pollard"
# This should be enough of a context window to process four transcriptions at a
# time, concurrently, from the Jeopardy web application.
CONTEXT_LENGTH=4096
EVAL_BATCH_SIZE=512

echo "Loading model: ${MODEL_ID}..."

curl --silent --request POST "${API_URL}" \
  --header "Content-Type: application/json" \
  --data "{
    \"model\": \"${MODEL_ID}\",
    \"context_length\": ${CONTEXT_LENGTH},
    \"eval_batch_size\": ${EVAL_BATCH_SIZE},
    \"flash_attention\": true,
    \"offload_kv_cache_to_gpu\": true,
    \"echo_load_config\": true
  }" | jq . || cat