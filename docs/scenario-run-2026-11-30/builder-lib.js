// Drives the config engine that ships inside the HTML builder (the same code the page runs), without the page.
// Used by one driver.js per scenario: see ../builder-driver.md. CLI: node builder-lib.js rack <label> [1|2]
const fs = require('fs'), vm = require('vm'), path = require('path'), cp = require('child_process');
const TOOL = path.join(__dirname, '..', '..', 'Netsec', 'tool');
const HTML = path.join(TOOL, 'ict2217-topology-config-builder.html');

function loadEngine() {
  const html = fs.readFileSync(HTML, 'utf8');
  const eng = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1])
    .find(s => s.includes('ICT2217 topology -> config engine'));
  if (!eng) throw new Error('engine script not found in ' + HTML);
  const box = {}; box.window = box; box.self = box;
  vm.runInNewContext(eng.replace(/<\\\/script/g, '</script'), box);
  if (!box.ENG) throw new Error('the page did not export ENG');
  return box.ENG;
}
const E = loadEngine();
function version() { try { return fs.readFileSync(path.join(TOOL,'VERSION'),'utf8').trim(); } catch (e) { return 'unknown'; } }

// A session = one canvas. Every call is logged, so builder.txt shows exactly what a student would have done.
function session(scenario, rack, isp) {
  const st = E.newState(), log = [];
  const m = /^(\d)([A-F])$/i.exec(rack || '');
  if (m) { st.rack.row = +m[1]; st.rack.col = m[2].toUpperCase(); st.rack.isp = String(isp || 1); log.push('RACK ' + rack.toUpperCase() + ', ISP' + st.rack.isp); }
  const D = n => { const d = E.devByName(st, n); if (!d) throw new Error('no device ' + n); return d; };
  const port = (d, p) => p ? E.expandPort(p) : E.hostPort(st, d);
  const S = {
    E, st, D, log,
    device(type, name) { log.push('DEVICE ' + type + ' ' + name); return E.addDevice(st, type, 0, 0, name); },
    cable(a, ap, b, bp, mode) { const A = D(a), B = D(b), c = E.addCable(st, A.id, port(A, ap), B.id, port(B, bp)); if (mode && c) c.mode = mode;
      log.push('CABLE ' + a + ' ' + (ap || 'NIC') + ' - ' + b + ' ' + (bp || 'NIC') + (mode ? ' (' + mode + ')' : '')); return c; },
    range(sw, ports, vlan) { const r = E.rangeDef(); r.ports = ports; r.vlan = String(vlan); D(sw).cfg.ranges.push(r); log.push('RANGE ' + sw + ' ' + ports + ' = VLAN ' + vlan); return r; },
    question(text) { st.question = text; const d = E.detect(st, text); log.push('QUESTION pasted. Builder ticked: ' + (d.acts.map(a => a.label).join(' | ') || 'nothing'));
      d.hints.forEach(h => log.push('  hint: ' + h)); return d; },
    table(text) { st.table = text; E.applyTable(st, text).forEach(r => log.push('TABLE ' + (r.ok ? 'ok  ' : 'BAD ') + r.line + '  ->  ' + r.msg)); },
    hand(what, fn) { log.push('BY HAND: ' + what); fn(st); },          // anything the paste boxes did not do
    address(dev, p, ip, prefix) { const d = D(dev); st.addr[d.id + '|' + (p ? E.expandPort(p) : 'NIC')] = { ip, p: String(prefix) }; log.push('BY HAND: grid ' + dev + ' ' + (p || 'NIC') + ' = ' + ip + '/' + prefix); },
    vlan(id, v) { st.vlans[String(id)] = Object.assign(st.vlans[String(id)] || {}, v); log.push('BY HAND: VLAN ' + id + ' ' + JSON.stringify(v)); },
    baseline() { st.baseline = E.snapshot(st); log.push('TO UPDATE: earlier questions are now on the devices (baseline taken); only new lines are pasted from here'); },
    assume() { log.push('ASSUME pressed: ' + E.assume(st) + ' subnet(s) invented by the builder'); },
    save(dir) { const R = E.run(st), o = [];
      o.push('SCENARIO: ' + scenario, 'TOOL: ict2217-topology-config-builder.html @ ' + version() + ' (engine driven by node, not the page)', '',
        'STEPS (everything done in the builder, in order)', ...log.map(l => '  ' + l), '',
        'WARNINGS (the builder\'s Checks tab)', ...(R.warns.length ? R.warns.map(w => '  [' + (w.dev || '-') + '] ' + w.m) : ['  none']));
      R.configs.forEach(c => { o.push('', '===== ' + c.name + ' (' + c.role + ')', ...c.lines); if (c.part2 && c.part2.length) o.push('! ---- part 2 (pasted after: enable view, then the enable secret)', ...c.part2); o.push('-- checks: ' + (c.ver || []).join(' | ')); });
      if (st.baseline) { o.push('', '##### TO UPDATE (only the new or changed lines the student pastes on top of the earlier questions; "Show only the new lines" ticked)');
        R.configs.forEach(c => { const d = E.diffCfg(st.baseline[c.name] || [], c.lines); if (!d.inc.some(l => !/^(enable|configure terminal|end)$/.test(l)) && !d.gone.length) return;
          o.push('', '===== UPDATE ' + c.name, ...d.inc); if (d.gone.length) o.push('! no longer in the full config (not removed by the paste): ' + d.gone.join(' | ')); }); }
      o.push('', '===== TEST STEPS');
      (R.demo.tests || []).forEach(t => { o.push('# ' + t.title); t.rows.forEach(x => o.push('  ' + x.dev + ' :: ' + x.cmd + (x.expect ? '  => ' + x.expect : ''))); });
      (R.demo.proofs || []).forEach(x => o.push('  proof ' + x.dev + ' :: ' + x.cmd + (x.expect ? '  => ' + x.expect : '')));
      const file = path.join(dir, 'builder.txt'); fs.writeFileSync(file, o.join('\n') + '\n');
      console.log(file + ': ' + R.configs.length + ' devices, ' + R.warns.length + ' warnings'); return R; }
  };
  return S;
}
module.exports = { E, session, version };

if (require.main === module && process.argv[2] === 'rack') {
  const m = /^(\d)([A-F])$/i.exec(process.argv[3] || ''); if (!m) { console.error('usage: node builder-lib.js rack <label, e.g. 1C> [1|2]'); process.exit(2); }
  const a = E.appx({ mode: 'formula', row: +m[1], col: m[2], isp: process.argv[4] || '1' });
  console.log(a.label + ': R2 g0/0/0 ' + a.edge + '/30, ISP ' + a.isp + ', public block ' + a.pub.key + ' (usable ' + a.pub.first + ' - ' + a.pub.last + ')');
}
