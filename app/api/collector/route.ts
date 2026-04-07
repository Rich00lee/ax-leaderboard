import { NextResponse } from "next/server";

// 최신 collector.sh 본문을 반환 — 자동 업데이트용
export async function GET() {
  const script = `#!/bin/bash
set -e

INSTALL_DIR="$HOME/.claude-leaderboard"
source "$INSTALL_DIR/.env"
LAST_SYNC_FILE="$INSTALL_DIR/.last_sync"
COLLECTOR="$INSTALL_DIR/collector.sh"

# 자동 업데이트: 서버에서 최신 collector 다운로드
curl -sf --max-time 5 "$SERVICE_URL/api/collector" -o "$COLLECTOR" 2>/dev/null && chmod +x "$COLLECTOR" || true

CLAUDE_DIR="$HOME/.claude/projects"

if [ -f "$LAST_SYNC_FILE" ]; then
  LAST_SYNC=$(cat "$LAST_SYNC_FILE")
else
  LAST_SYNC=0
fi

SESSIONS_JSON="[]"
EVENTS_JSON="[]"
FOUND_SESSIONS=0
FOUND_EVENTS=0

# === Claude Code 세션 수집 ===
if [ -d "$CLAUDE_DIR" ]; then
  for project_dir in "$CLAUDE_DIR"/*/; do
    [ -d "$project_dir" ] || continue

    for session_file in "$project_dir"*.jsonl; do
      [ -f "$session_file" ] || continue

      if [[ "$(uname)" == "Darwin" ]]; then
        FILE_MTIME=$(stat -f %m "$session_file")
      else
        FILE_MTIME=$(stat -c %Y "$session_file")
      fi

      [ "$FILE_MTIME" -le "$LAST_SYNC" ] && continue

      SESSION_ID=$(basename "$session_file" .jsonl)

      PARSED=$(python3 -c "
import json, sys
from collections import Counter

input_t = output_t = cache_create = cache_read = 0
models = Counter()
first_ts = None

for line in open('$session_file'):
    line = line.strip()
    if not line:
        continue
    try:
        obj = json.loads(line)
    except:
        continue
    if obj.get('type') != 'assistant':
        continue
    msg = obj.get('message', {})
    usage = msg.get('usage')
    if not usage:
        continue
    input_t += usage.get('input_tokens', 0)
    output_t += usage.get('output_tokens', 0)
    cache_create += usage.get('cache_creation_input_tokens', 0)
    cache_read += usage.get('cache_read_input_tokens', 0)
    model = msg.get('model', 'unknown')
    models[model] += 1
    ts = obj.get('timestamp')
    if ts and not first_ts:
        first_ts = ts

if input_t + output_t + cache_create + cache_read == 0:
    sys.exit(1)

top_model = models.most_common(1)[0][0] if models else 'unknown'
print(json.dumps({
    'session_id': '$SESSION_ID',
    'model': top_model,
    'input_tokens': input_t,
    'output_tokens': output_t,
    'cache_creation_tokens': cache_create,
    'cache_read_tokens': cache_read,
    'recorded_at': first_ts or '$(date -u +%Y-%m-%dT%H:%M:%SZ)'
}))
" 2>/dev/null) || continue

      if [ "$FOUND_SESSIONS" -eq 0 ]; then
        SESSIONS_JSON="[$PARSED"
      else
        SESSIONS_JSON="$SESSIONS_JSON,$PARSED"
      fi
      FOUND_SESSIONS=$((FOUND_SESSIONS + 1))
    done
  done
fi

# === Codex 세션 수집 ===
CODEX_DIR="$HOME/.codex/sessions"
if [ -d "$CODEX_DIR" ]; then
  while read session_file; do
    [ -f "$session_file" ] || continue

    if [[ "$(uname)" == "Darwin" ]]; then
      FILE_MTIME=$(stat -f %m "$session_file")
    else
      FILE_MTIME=$(stat -c %Y "$session_file")
    fi

    [ "$FILE_MTIME" -le "$LAST_SYNC" ] && continue

    FILENAME=$(basename "$session_file" .jsonl)
    SESSION_ID="codex_\${FILENAME}"

    PARSED_EVENTS=$(python3 -c "
import json, sys

event_idx = 0
prev_direct = None
prev_cached = None
prev_output = None

for line in open('$session_file'):
    line = line.strip()
    if not line:
        continue
    try:
        obj = json.loads(line)
    except:
        continue
    if obj.get('type') == 'event_msg':
        payload = obj.get('payload') or {}
        if payload.get('type') == 'token_count':
            info = payload.get('info')
            if info and info.get('total_token_usage'):
                usage = info['total_token_usage']
                raw_input = usage.get('input_tokens', 0)
                cached_input = usage.get('cached_input_tokens', 0)
                output_tokens = usage.get('output_tokens', 0)

                current_direct = max(0, raw_input - cached_input)
                if prev_direct is None:
                    delta_direct = current_direct
                    delta_cached = cached_input
                    delta_output = output_tokens
                else:
                    delta_direct = current_direct - prev_direct
                    delta_cached = cached_input - prev_cached
                    delta_output = output_tokens - prev_output

                prev_direct = current_direct
                prev_cached = cached_input
                prev_output = output_tokens

                if delta_direct <= 0 and delta_cached <= 0 and delta_output <= 0:
                    continue

                print(json.dumps({
                    'source': 'codex',
                    'session_id': '$SESSION_ID',
                    'event_key': f'{event_idx:06d}',
                    'model': 'codex',
                    'input_tokens': max(0, delta_direct),
                    'output_tokens': max(0, delta_output),
                    'cache_creation_tokens': 0,
                    'cache_read_tokens': max(0, delta_cached),
                    'recorded_at': obj.get('timestamp') or '$(date -u +%Y-%m-%dT%H:%M:%SZ)'
                }))
                event_idx += 1
" 2>/dev/null) || continue

    [ -z "$PARSED_EVENTS" ] && continue

    while IFS= read -r EVENT_JSON; do
      [ -z "$EVENT_JSON" ] && continue
      if [ "$FOUND_EVENTS" -eq 0 ]; then
        EVENTS_JSON="[$EVENT_JSON"
      else
        EVENTS_JSON="$EVENTS_JSON,$EVENT_JSON"
      fi
      FOUND_EVENTS=$((FOUND_EVENTS + 1))
    done <<< "$PARSED_EVENTS"
  done < <(find "$CODEX_DIR" -name "*.jsonl" -type f 2>/dev/null)
fi

if [ "$FOUND_SESSIONS" -eq 0 ] && [ "$FOUND_EVENTS" -eq 0 ]; then
  echo "$(date): 새로운 usage 없음"
  exit 0
fi

[ "$FOUND_SESSIONS" -gt 0 ] && SESSIONS_JSON="$SESSIONS_JSON]" || SESSIONS_JSON="[]"
[ "$FOUND_EVENTS" -gt 0 ] && EVENTS_JSON="$EVENTS_JSON]" || EVENTS_JSON="[]"

RESPONSE=$(curl -s -w "\\n%{http_code}" -X POST "$SERVICE_URL/api/usage" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer $API_KEY" \\
  -d "{\\"sessions\\": $SESSIONS_JSON, \\"events\\": $EVENTS_JSON}")

HTTP_CODE=$(echo "$RESPONSE" | tail -1)
BODY=$(echo "$RESPONSE" | head -1)

if [ "$HTTP_CODE" = "200" ]; then
  echo "$(date): Claude 세션 \${FOUND_SESSIONS}개, Codex 이벤트 \${FOUND_EVENTS}개 전송 완료"
  date +%s > "$LAST_SYNC_FILE"
else
  echo "$(date): 전송 실패 (HTTP $HTTP_CODE): $BODY" >&2
  exit 1
fi
`;

  return new NextResponse(script, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
