const { chromium } = require('playwright'); const path=require('path'); let bad=0; function ok(c,m){ if(!c){ bad++; console.log('FAIL',m); } else console.log('ok  ',m); }
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1400,height:1000}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
  await p.goto('file://'+path.resolve('ict2217-topology-config-builder.html'));
  await p.getByText('Past Q2',{exact:true}).first().click(); await p.waitForTimeout(300);
  const ids=await p.evaluate(()=>{ const st=window.TOOL.state; const r2=st.devices.find(x=>x.name==='R2'), fw=st.devices.find(x=>x.name==='FW1'); r2.cfg.t3.ntp.mode='client'; r2.cfg.t3.ntp.auth=true; fw.cfg.t3.ntp.mode='client'; fw.cfg.t3.ntp.auth=true; window.TOOL.refresh(); return {r2:r2.id,fw:fw.id}; });
  await p.locator('[data-dev="'+ids.fw+'"]').first().click(); await p.waitForTimeout(200);
  ok(await p.locator('#panel [data-act="ntpGoogle"]').count()===0,'no Google button on the firewall');
  await p.locator('[data-dev="'+ids.r2+'"]').first().click(); await p.waitForTimeout(200);
  const btn=p.locator('#panel [data-act="ntpGoogle"]'); ok(await btn.count()===1,'Google button shown on R2 (NTP client)');
  if(await btn.count()){ if(!(await btn.isVisible())){ await p.locator('#panel details[data-k="t3"] > summary').click(); await p.waitForTimeout(150); } await btn.click(); await p.waitForTimeout(250); }
  const v=await p.locator('#panel [data-p="D.cfg.t3.ntp.server"]').inputValue(); ok(v==='216.239.35.0','box filled: '+v);
  const r2t=await p.evaluate(()=>window.TOOL.pasteText('R2')), fwt=await p.evaluate(()=>window.TOOL.pasteText('FW1'));
  ok(/^ntp server 216\.239\.35\.0$/m.test(r2t),'R2 config has ntp server 216.239.35.0'); ok(!/^ntp authenticate/m.test(r2t),'R2 has no ntp authenticate');
  ok(/^ntp server \S+ key 1 source outside$/m.test(fwt),'FW1 points at R2 with key 1: '+(fwt.match(/^ntp server.*$/m)||[''])[0]);
  console.log('errors:',errs.length?errs:'none'); console.log(bad?('ntpbtn: '+bad+' FAILED'):'ntpbtn: all ok'); await b.close(); })();
