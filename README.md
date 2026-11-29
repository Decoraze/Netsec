# Netsec: ICT2217 topology to config builder

One offline HTML page for the ICT2217 Network Security rack practical. Drag devices onto a canvas, cable them port to port, tick the defences and tasks the paper asks for, paste the addressing table, and it writes the full config for every device, prerequisites included, plus test steps and a written answer.

**Open:** `tool/ict2217-topology-config-builder.html` in Chrome or Edge. No internet needed.

## Build and test
Source is in `tool/` (`engine1-5.js` = config engine, `ui1-3.js` = page, `style.css`, `index.src.html`).

```
cd tool
python3 build.py          # writes engine.js and ict2217-topology-config-builder.html
node scen.js              # page scenarios (Playwright, Chromium)
node smoke.js             # page errors and network requests
for t in t2 new more upd extra aclui hosts usable tests fwt3 sw2bug; do node $t.js; done
node usableui.js; node fwt3ui.js
```

## Status (29 Nov 2026)
Every option used by the past papers (AY2024-25 Q1-Q3 and the ping sweep version) and this year's written paper was pasted on rack 1D (C9200L / C9300L on IOS-XE 17.12, C8200L, FPR-1010 on ASA 9.20) and accepted, then tested working. Details and the fixes made on the day: `docs/RACK-TEST-LOG-2026-11-29.md`. Tool notes: `docs/TOOL-TOPOLOGY-CONFIG-BUILDER-2026-11-28.md`.

Not covered (type in the Extra lines box): OSPF, EtherChannel, router-on-a-stick, loopbacks, storm control.

Passwords in the tool are placeholders (`Cisco123` etc.). Change them in "Names and secrets" when the paper gives its own. On the lab firewall a password may not contain 3 repeated or sequential characters.
