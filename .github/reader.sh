set -eu
export NO_AT_BRIDGE=0
openbox >/dev/null 2>&1 &
sleep 2
gsettings set org.gnome.desktop.interface toolkit-accessibility true
export GTK_MODULES=gail:atk-bridge
export ACCESSIBILITY_ENABLED=1
export GNOME_ACCESSIBILITY=1
export DBUS_FATAL_WARNINGS=0
orca --version
orca --help | grep -i debug
orca --debug-file="$RUNNER_TEMP/orca-debug" --disable=braille --enable=speech >"$RUNNER_TEMP/orca-log" 2>&1 &
pid=$!
sleep 6
"$RUNNER_TEMP/env/bin/python" -u .github/reader.py
sleep 2
kill "$pid" || true
python3 - <<'PY'
import os,pathlib,re
p=pathlib.Path(os.environ['RUNNER_TEMP'])
s=(p/'orca-debug').read_text(errors='replace') if (p/'orca-debug').exists() else ''
print('READER trace length',len(s))
print("READER last events",[l[:140] for l in s.splitlines()[-14:]])
print("READER console",[l[:140] for l in (p/"orca-log").read_text(errors="replace").splitlines()[-8:]])
print("READER hints",[l[:130] for l in s.splitlines() if re.search("ERROR|Exception|Traceback|not found|No active",l,re.I)][-8:])
print("READER speech samples",[l[:180] for l in s.splitlines() if "SPEECH OUTPUT" in l][-6:])
print("READER trace terms",[(k,s.lower().count(k.lower())) for k in ["chrome","invoice","Customer A","payoff","speech","focus"]])
lines=[l for l in s.splitlines() if re.search(r'speech|speak|utterance',l,re.I)]
for key in ['Open invoice 1001','Customer A','Print Invoice','Monthly payoff schedule']:
 print('READER',key,sum(key.lower() in l.lower() for l in lines))
for l in lines:
 if re.search('Open invoice 1001|Select Sample Customer A|Monthly payoff schedule',l,re.I) and re.search('SPEECH OUTPUT|Speaking|SPEECH:|utterance:',l,re.I):
  print('VOICE',l[:145])
if not s:
 print('READER diagnostic', [x for x in (p/'orca-log').read_text().splitlines() if 'error' in x.lower()][:2])
assert all(any(key.lower() in l.lower() for l in lines) for key in ['Open invoice 1001','Customer A','Monthly payoff schedule'])
PY
