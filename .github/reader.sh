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
pulseaudio --start --exit-idle-time=-1
pactl load-module module-null-sink sink_name=demo
pactl set-default-sink demo
export PYTHONUNBUFFERED=1
orca --debug-file="$RUNNER_TEMP/orca-debug" --disable=braille --enable=speech >"$RUNNER_TEMP/orca-log" 2>&1 &
pid=$!
sleep 6
"$RUNNER_TEMP/env/bin/python" -u .github/reader.py
sleep 2
kill "$pid" || true
sleep 2
python3 - <<'PY'
import os,pathlib,re
p=pathlib.Path(os.environ['RUNNER_TEMP'])
s='\n'.join(f.read_text(errors='replace') for f in p.glob('orca-debug*') if f.is_file())
print('READER trace length',len(s))
print('READER last events',[l[:140] for l in s.splitlines()[-4:]])
lines=[l for l in s.splitlines() if 'SPEECH OUTPUT:' in l]
print('READER utterances',len(lines))
for l in lines:
 if re.search('invoice|Customer A|Monthly payoff|schedule|Account|Estimate',l,re.I):
  print('VOICE',l.split(' {')[0][:160])
assert all(any(key.lower() in l.lower() for l in lines) for key in ['Open invoice 1001','Customer A','Monthly payoff schedule'])
PY
