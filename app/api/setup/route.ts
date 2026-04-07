import { NextRequest, NextResponse } from "next/server";

function generateWindowsScript(serviceUrl: string): string {
  return `# PowerShell — Leaderboard Setup
# 사용법: irm "URL" | iex; Setup -ApiKey YOUR_KEY

function Setup {
    param([Parameter(Mandatory=$true)][string]$ApiKey)

    $ErrorActionPreference = "Stop"

    function Find-PythonCommand {
        foreach ($candidate in @(
            @{ Command = "python"; Args = @("--version") },
            @{ Command = "python3"; Args = @("--version") },
            @{ Command = "py"; Args = @("-3", "--version") }
        )) {
            try {
                $ver = & $candidate.Command @($candidate.Args) 2>&1
                if ($ver -match "Python \\d+\\.\\d+") {
                    return $candidate
                }
            } catch { }
        }
        return $null
    }

    # Python 확인 (Microsoft Store 리디렉트 방지)
    $pythonInfo = Find-PythonCommand
    $pythonCmd = $pythonInfo.Command
    $pythonArgs = @()
    if ($pythonInfo) {
        $pythonArgs = @($pythonInfo.Args | Select-Object -First ([Math]::Max(0, $pythonInfo.Args.Count - 1)))
    }
    if (-not $pythonCmd) {
        Write-Host "[ERROR] Python이 필요합니다. python, python3, 또는 py -3로 실행 가능해야 합니다. https://python.org 에서 설치해주세요." -ForegroundColor Red
        return
    }

    # 최소 한 개의 usage source 확인
    $claudeDir = Join-Path $env:USERPROFILE ".claude\\projects"
    $codexDir = Join-Path $env:USERPROFILE ".codex\\sessions"
    if ((-not (Test-Path $claudeDir)) -and (-not (Test-Path $codexDir))) {
        Write-Host "[WARN] Claude Code 또는 Codex 세션 디렉토리가 없습니다. 먼저 도구를 사용해주세요." -ForegroundColor Yellow
        return
    }

    $installDir = Join-Path $env:USERPROFILE ".claude-leaderboard"
    $collectorPath = Join-Path $installDir "collector.ps1"
    $envPath = Join-Path $installDir ".env"

    Write-Host "[INFO] Leaderboard setup starting..."

    New-Item -ItemType Directory -Force -Path $installDir | Out-Null

    # .env 파일 생성 (BOM 없는 UTF-8)
    $envText = "API_KEY=$ApiKey" + [char]10 + "SERVICE_URL=${serviceUrl}"
    [System.IO.File]::WriteAllText($envPath, $envText, [System.Text.UTF8Encoding]::new($false))

    # parser.py 생성 (Python 코드를 별도 파일로 분리 — 경로 인젝션 방지)
    $parserPath = Join-Path $installDir "parser.py"
    $parserCode = @'
import json, sys, datetime
from collections import Counter

filepath = sys.argv[1]
session_id = sys.argv[2]
mode = sys.argv[3] if len(sys.argv) > 3 else 'claude'

if mode == 'claude':
    input_t = output_t = cache_create = cache_read = 0
    models = Counter()
    first_ts = None

    for line in open(filepath, encoding='utf-8'):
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
        'session_id': session_id,
        'model': top_model,
        'input_tokens': input_t,
        'output_tokens': output_t,
        'cache_creation_tokens': cache_create,
        'cache_read_tokens': cache_read,
        'recorded_at': first_ts or datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%SZ')
    }))
    sys.exit(0)

event_idx = 0
prev_direct = None
prev_cached = None
prev_output = None

for line in open(filepath, encoding='utf-8'):
    line = line.strip()
    if not line:
        continue
    try:
        obj = json.loads(line)
    except:
        continue
    if obj.get('type') != 'event_msg':
        continue
    payload = obj.get('payload') or {}
    if payload.get('type') != 'token_count':
        continue
    info = payload.get('info')
    if not info or not info.get('total_token_usage'):
        continue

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
        'session_id': session_id,
        'event_key': f'{event_idx:06d}',
        'model': 'codex',
        'input_tokens': max(0, delta_direct),
        'output_tokens': max(0, delta_output),
        'cache_creation_tokens': 0,
        'cache_read_tokens': max(0, delta_cached),
        'recorded_at': obj.get('timestamp') or datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%SZ')
    }))
    event_idx += 1
'@
    [System.IO.File]::WriteAllText($parserPath, $parserCode, [System.Text.UTF8Encoding]::new($false))

    # collector.ps1 생성 (single-quoted here-string — 변수 확장 방지)
    $collectorScript = @'
$ErrorActionPreference = "Stop"
$installDir = Join-Path $env:USERPROFILE ".claude-leaderboard"
$envPath = Join-Path $installDir ".env"
$lastSyncFile = Join-Path $installDir ".last_sync"
$claudeDir = Join-Path $env:USERPROFILE ".claude\\projects"
$codexDir = Join-Path $env:USERPROFILE ".codex\\sessions"
$parserPath = Join-Path $installDir "parser.py"
$logPath = Join-Path $installDir "collector.log"

# 로그 함수 — 콘솔 + 파일 동시 기록
function Log($msg) {
    $line = "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss'): $msg"
    Write-Host $line
    $line | Out-File -FilePath $logPath -Append -Encoding utf8
}

# .env 읽기 (BOM 제거)
$envRaw = [System.IO.File]::ReadAllText($envPath, [System.Text.UTF8Encoding]::new($false))
$envLines = $envRaw -split [char]10 | ForEach-Object { $_.Trim() }
$apiKey = ($envLines | Where-Object { $_ -match "^API_KEY=" } | Select-Object -First 1) -replace "^API_KEY=", ""
$serviceUrl = ($envLines | Where-Object { $_ -match "^SERVICE_URL=" } | Select-Object -First 1) -replace "^SERVICE_URL=", ""

# Python 경로 탐색 (Setup과 동일 로직)
function Find-PythonCommand {
    foreach ($candidate in @(
        @{ Command = "python"; Args = @("--version") },
        @{ Command = "python3"; Args = @("--version") },
        @{ Command = "py"; Args = @("-3", "--version") }
    )) {
        try {
            $ver = & $candidate.Command @($candidate.Args) 2>&1
            if ($ver -match "Python \\d+\\.\\d+") {
                return $candidate
            }
        } catch { }
    }
    return $null
}

$pythonInfo = Find-PythonCommand
$pythonCmd = $pythonInfo.Command
$pythonArgs = @()
if ($pythonInfo) {
    $pythonArgs = @($pythonInfo.Args | Select-Object -First ([Math]::Max(0, $pythonInfo.Args.Count - 1)))
}
if (-not $pythonCmd) {
    Log "ERROR: Python을 찾을 수 없습니다. python, python3, 또는 py -3로 실행 가능한지 확인하세요."
    exit 1
}

$lastSync = 0
if (Test-Path $lastSyncFile) {
    $raw = (Get-Content $lastSyncFile -Raw).Trim()
    if ($raw -match '^\\d+$') { $lastSync = [long]$raw }
}

Log "--- collector start ---"
Log "python: $pythonCmd $($pythonArgs -join ' ') ($(& $pythonCmd @($pythonArgs + '--version') 2>&1))"
Log "last_sync: $lastSync ($(if ($lastSync -eq 0) { 'never' } else { [DateTimeOffset]::FromUnixTimeSeconds($lastSync).LocalDateTime }))"
Log "claude_dir: $claudeDir"
Log "codex_dir: $codexDir"

$sessions = [System.Collections.ArrayList]::new()
$events = [System.Collections.ArrayList]::new()
$foundSessions = 0
$foundEvents = 0
$totalFiles = 0
$skippedFiles = 0

if (Test-Path $claudeDir) {
    Get-ChildItem -Path $claudeDir -Directory -ErrorAction SilentlyContinue | ForEach-Object {
        Get-ChildItem -Path $_.FullName -Filter "*.jsonl" -ErrorAction SilentlyContinue | ForEach-Object {
            $totalFiles++
            $fileMtime = [long]([DateTimeOffset]$_.LastWriteTimeUtc).ToUnixTimeSeconds()
            if ($fileMtime -le $lastSync) { $skippedFiles++; return }

            $sessionId = $_.BaseName

            try {
                $result = & $pythonCmd @($pythonArgs + @($parserPath, $_.FullName, $sessionId, "claude")) 2>$null
                if ($LASTEXITCODE -eq 0 -and $result) {
                    [void]$sessions.Add(($result | ConvertFrom-Json))
                    $foundSessions++
                }
            } catch { }
        }
    }
}

if (Test-Path $codexDir) {
    Get-ChildItem -Path $codexDir -Recurse -Filter "*.jsonl" -File -ErrorAction SilentlyContinue | ForEach-Object {
        $totalFiles++
        $fileMtime = [long]([DateTimeOffset]$_.LastWriteTimeUtc).ToUnixTimeSeconds()
        if ($fileMtime -le $lastSync) { $skippedFiles++; return }

        $sessionId = "codex_$($_.BaseName)"

        try {
            $result = & $pythonCmd @($pythonArgs + @($parserPath, $_.FullName, $sessionId, "codex")) 2>$null
            if ($LASTEXITCODE -eq 0 -and $result) {
                foreach ($line in @($result)) {
                    if (-not [string]::IsNullOrWhiteSpace($line)) {
                        [void]$events.Add(($line | ConvertFrom-Json))
                        $foundEvents++
                    }
                }
            }
        } catch { }
    }
}

if ($foundSessions -eq 0 -and $foundEvents -eq 0) {
    Log "no new usage (scanned: $totalFiles files, skipped: $skippedFiles already synced)"
    exit 0
}

$body = @{
    sessions = $sessions.ToArray()
    events = $events.ToArray()
} | ConvertTo-Json -Depth 10
$headers = @{
    "Content-Type" = "application/json; charset=utf-8"
    "Authorization" = "Bearer $apiKey"
}

try {
    $bodyBytes = [System.Text.Encoding]::UTF8.GetBytes($body)
    Invoke-RestMethod -Uri "$serviceUrl/api/usage" -Method Post -Body $bodyBytes -Headers $headers
    Log "Claude sessions: $foundSessions, Codex events: $foundEvents sent (scanned: $totalFiles files)"
    [long]([DateTimeOffset]::UtcNow).ToUnixTimeSeconds() | Set-Content -Path $lastSyncFile -NoNewline
} catch {
    Log "send failed - $_"
    exit 1
}
'@
    # Windows PowerShell 5.1은 UTF-8 without BOM 스크립트의 한글을 깨뜨릴 수 있다.
    [System.IO.File]::WriteAllText($collectorPath, $collectorScript, [System.Text.UTF8Encoding]::new($true))

    # Windows 작업 스케줄러 등록 (1시간 간격)
    $taskName = "ClaudeLeaderboardCollector"

    try {
        $existingTask = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
        if ($existingTask) {
            Unregister-ScheduledTask -TaskName $taskName -Confirm:$false
        }

        $action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument ("-NoProfile -ExecutionPolicy Bypass -File """ + $collectorPath + """")

        $trigger = New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval (New-TimeSpan -Hours 1) -RepetitionDuration (New-TimeSpan -Days 9999)

        $principal = New-ScheduledTaskPrincipal -UserId $env:USERNAME -LogonType S4U -RunLevel Limited
        $settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -DontStopIfGoingOnBatteries -AllowStartIfOnBatteries

        Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Description "Claude Code usage collector" | Out-Null

        Write-Host ""
        Write-Host "[OK] 설정 완료!" -ForegroundColor Green
        Write-Host "   설치 경로: $installDir"
        Write-Host "   수집 방식: Windows 작업 스케줄러 (1시간 간격)"
        Write-Host ""
        Write-Host "[TIP] 지금 바로 첫 수집을 실행하려면:"
        Write-Host ("   powershell -ExecutionPolicy Bypass -File """ + $collectorPath + """")
    } catch {
        Write-Host ""
        Write-Host "[WARN] 작업 스케줄러 등록에 실패했습니다: $_" -ForegroundColor Yellow
        Write-Host "   수동으로 실행할 수 있습니다:"
        Write-Host ("   powershell -ExecutionPolicy Bypass -File """ + $collectorPath + """")
        Write-Host ""
        Write-Host "   또는 관리자 권한으로 PowerShell을 열고 다시 시도해주세요."
    }
}
`;
}

export async function GET(request: NextRequest) {
  const serviceUrl = request.nextUrl.origin;
  const platform = request.nextUrl.searchParams.get("platform");

  if (platform === "windows") {
    return new NextResponse(generateWindowsScript(serviceUrl), {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const script = `#!/bin/bash
set -e

# 사전 요구사항 확인
if ! command -v python3 &> /dev/null; then
  echo "❌ python3이 필요합니다. brew install python3 으로 설치해주세요."
  exit 1
fi

if [ ! -d "$HOME/.claude/projects" ]; then
  echo "⚠️ Claude Code 프로젝트 디렉토리가 없습니다. Claude Code를 먼저 사용해주세요."
  exit 1
fi

API_KEY="\${1:?API 키를 인자로 전달해주세요}"
SERVICE_URL="${serviceUrl}"
INSTALL_DIR="$HOME/.claude-leaderboard"
COLLECTOR="$INSTALL_DIR/collector.sh"

echo "🏆 Leaderboard setup starting..."

mkdir -p "$INSTALL_DIR"

echo "API_KEY=$API_KEY" > "$INSTALL_DIR/.env"
echo "SERVICE_URL=$SERVICE_URL" >> "$INSTALL_DIR/.env"
chmod 600 "$INSTALL_DIR/.env"

cat > "$COLLECTOR" << 'COLLECTOR_SCRIPT'
#!/bin/bash
set -e

INSTALL_DIR="$HOME/.claude-leaderboard"
source "$INSTALL_DIR/.env"
LAST_SYNC_FILE="$INSTALL_DIR/.last_sync"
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
  echo "$(date): Claude 세션 $FOUND_SESSIONS개, Codex 이벤트 $FOUND_EVENTS개 전송 완료"
  date +%s > "$LAST_SYNC_FILE"
else
  echo "$(date): 전송 실패 (HTTP $HTTP_CODE): $BODY" >&2
  exit 1
fi
COLLECTOR_SCRIPT
chmod +x "$COLLECTOR"

# launchd plist 생성 (cron 대신 launchd를 기본으로 사용)
PLIST_NAME="com.claude-leaderboard.collector"
PLIST_PATH="$HOME/Library/LaunchAgents/$PLIST_NAME.plist"
mkdir -p "$HOME/Library/LaunchAgents"
cat > "$PLIST_PATH" << PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>$PLIST_NAME</string>
    <key>ProgramArguments</key>
    <array>
        <string>/bin/bash</string>
        <string>$COLLECTOR</string>
    </array>
    <key>StartInterval</key>
    <integer>3600</integer>
    <key>StandardOutPath</key>
    <string>$INSTALL_DIR/collector.log</string>
    <key>StandardErrorPath</key>
    <string>$INSTALL_DIR/collector.log</string>
    <key>RunAtLoad</key>
    <true/>
</dict>
</plist>
PLIST

# 기존 cron 항목이 있으면 제거 (이전 버전 셋업 호환)
if crontab -l 2>/dev/null | grep -q "$COLLECTOR"; then
  crontab -l 2>/dev/null | grep -v "$COLLECTOR" | crontab -
fi

# launchd 등록 (이미 등록된 경우 먼저 해제)
launchctl bootout "gui/$(id -u)/$PLIST_NAME" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$PLIST_PATH"

echo ""
echo "✅ 설정 완료!"
echo "   설치 경로: $INSTALL_DIR"
echo "   수집 방식: launchd (Mac 절전 후 깨어나면 자동 실행)"
echo "   수집 주기: 매 1시간"
echo "   로그 파일: $INSTALL_DIR/collector.log"
echo ""
echo "🔄 지금 바로 첫 수집을 실행하려면:"
echo "   $COLLECTOR"
`;

  return new NextResponse(script, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}
