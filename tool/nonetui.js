// "No Internet" ticks: port-range tick writes the ACL on both gateways, host tick on the firewall, reader sentence ticks it, nothing changes untouched
const { chromium } = require('playwright'); const path=require('path'), fs=require('fs'); let bad=0; function ok(c,m){ if(!c){ bad++; console.log('FAIL',m); } else console.log('ok  ',m); }
const P2=fs.readFileSync(path.join(__dirname,'sugfix-p2.json'),'utf8');
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1400,height:1000}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
  await p.goto('file://'+path.resolve(__dirname,'ict2217-topology-config-builder.html')); await p.waitForTimeout(200);
  const txt=n=>p.evaluate(n=>window.TOOL.pasteText(n),n);
  await p.evaluate(s=>window.TOOL.set(JSON.parse(s)),P2); await p.waitForTimeout(300);
  const before={DSW1:await txt('DSW1'),DSW2:await txt('DSW2'),FW1:await txt('FW1')};
  ok(!/NO-INTERNET/.test(before.DSW1+before.DSW2+before.FW1),'nothing written while unticked');
  const ids=await p.evaluate(()=>{ const st=window.TOOL.state; return {sw2:st.devices.find(d=>d.name==='SW2').id,pcc:st.devices.find(d=>d.name==='PC-C').id}; });
  await p.locator('[data-dev="'+ids.sw2+'"]').first().click(); await p.waitForTimeout(200);
  const box=p.locator('#panel [data-p="D.cfg.ranges.0.noNet"]'); ok(await box.count()===1,'SW2 range shows the "No Internet for this VLAN" tick');
  if(!(await box.isVisible())){ const det=p.locator('#panel details').filter({has:box}).first(); await det.locator('summary').first().click(); await p.waitForTimeout(150); }
  await box.check(); await p.waitForTimeout(300);
  const d1=await txt('DSW1'), d2=await txt('DSW2');
  ok(/ip access-list extended NO-INTERNET-40[\s\S]*deny ip 10\.40\.40\.0 0\.0\.0\.127 any[\s\S]*permit ip any any[\s\S]*interface Vlan40\n ip access-group NO-INTERNET-40 in/.test(d1),'DSW1 gets NO-INTERNET-40 on Vlan40 in');
  ok(/interface Vlan40\n ip access-group NO-INTERNET-40 in/.test(d2),'DSW2 gets it too (HSRP standby)');
  ok(/permit ip 10\.40\.40\.0 0\.0\.0\.127 224\.0\.0\.0 15\.255\.255\.255/.test(d1),'multicast kept (HSRP hellos)');
  ok(d1.replace(/ip access-list extended NO-INTERNET-40[\s\S]*?\n exit\ninterface Vlan40\n ip access-group NO-INTERNET-40 in\n exit\n/,'')===before.DSW1,'nothing else changed on DSW1');
  // host tick on the web server
  await p.locator('[data-dev="'+ids.pcc+'"]').first().click(); await p.waitForTimeout(200);
  const hb=p.locator('#panel [data-p="D.cfg.noNet"]'); ok(await hb.count()===1,'host panel shows the No Internet tick');
  await hb.check(); await p.waitForTimeout(300); const f=await txt('FW1');
  ok(/access-list NO-INTERNET extended deny ip host 192\.168\.90\.10 any/.test(f)&&/access-group NO-INTERNET out interface outside/.test(f),'FW1 filters PC-C out of the outside zone');
  // explain table row
  await p.evaluate(()=>window.TOOL.refresh()); const say=await p.evaluate(()=>window.TOOL.result.demo.say.filter(r=>r.t==='No Internet').length); ok(say>=3,'explain rows for No Internet: '+say);
  // reader
  await p.evaluate(s=>window.TOOL.set(JSON.parse(s)),P2); await p.waitForTimeout(250);
  if(!(await p.locator('#qText').isVisible())) await p.locator('#qBox > summary').click();
  await p.fill('#qText','PC-A is able to access the Internet but PC-B is not.'); await p.click('#bDetect'); await p.waitForTimeout(300);
  ok(/VLAN 40 \(PC-B's ports\) → No Internet/.test(await p.locator('#qChips').innerText()),'reader ticks it from "…but PC-B is not"');
  ok(/NO-INTERNET-40/.test(await txt('DSW1')),'and the configs follow');
  // Time-limited access tick shows its fields and writes a time-range on both gateways (Internet variant)
  await p.evaluate(s=>window.TOOL.set(JSON.parse(s)),P2); await p.waitForTimeout(250);
  await p.locator('[data-dev="'+ids.sw2+'"]').first().click(); await p.waitForTimeout(200);
  const tb=p.locator('#panel [data-p="D.cfg.ranges.0.tw.on"]'); if(!(await tb.isVisible())){ const det=p.locator('#panel details').filter({has:tb}).first(); await det.locator('summary').first().click(); await p.waitForTimeout(150); }
  await tb.check(); await p.waitForTimeout(300); ok(await p.locator('#panel [data-p="D.cfg.ranges.0.tw.from"]').count()===1,'time fields appear after ticking');
  const t1=await txt('DSW1'), t2=await txt('DSW2'); ok(/time-range TR-VLAN40\n periodic weekdays 8:00 to 18:00/.test(t1)&&/permit ip 10\.40\.40\.0 0\.0\.0\.127 any time-range TR-VLAN40/.test(t1)&&/interface Vlan40\n ip access-group TIME-VLAN40 in/.test(t2),'time-range ACL on both gateways');
  console.log('errors:',errs.length?errs:'none'); if(errs.length) bad++; console.log(bad?('nonetui: '+bad+' FAILED'):'nonetui: all ok'); await b.close(); })();
