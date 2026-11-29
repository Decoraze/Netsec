const { chromium } = require('playwright'); const path=require('path'); let bad=0; function ok(c,m){ if(!c){ bad++; console.log('FAIL',m); } }
(async()=>{ const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1400,height:1000},permissions:['clipboard-read','clipboard-write']}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
  await p.goto('file://'+path.resolve('ict2217-topology-config-builder.html'));
  await p.getByText('Past Q2',{exact:true}).first().click(); await p.waitForTimeout(300);
  await p.evaluate(()=>{ const s=JSON.parse(JSON.stringify(window.TOOL.st())); return 1; }).catch(()=>0);
  const okSet=await p.evaluate(()=>{ try{ const st=window.TOOL.state; const d=st.devices.find(x=>x.name==='FW1'); d.cfg.t3.ssh.on=true; window.TOOL.refresh(); return true; }catch(e){ return String(e); } });
  console.log('set via TOOL:',okSet); await p.waitForTimeout(300);
  await p.locator('[data-tab="Cfg"]').click(); await p.waitForTimeout(200);
  const hand=await p.locator('#tabCfg i.hand').allInnerTexts(); console.log('hand lines:',JSON.stringify(hand));
  ok(hand.some(t=>/crypto key generate rsa/.test(t)),'key line shown as type-it-yourself');
  await p.locator('[data-copy="FW1"]').click(); await p.waitForTimeout(200); const clip=await p.evaluate(()=>navigator.clipboard.readText());
  ok(!/crypto key generate/.test(clip)&&/domain-name/.test(clip)&&!/^enable/m.test(clip),'Copy leaves the key line out');
  console.log('errors:',errs.length?errs:'none'); console.log(bad?('fwt3ui: '+bad+' FAILED'):'fwt3ui: all ok'); await b.close(); })();
