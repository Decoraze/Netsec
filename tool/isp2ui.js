const { chromium } = require('playwright'); const path=require('path'); let bad=0; function ok(c,m){ if(!c){ bad++; console.log('FAIL',m); } }
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1400,height:1000}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
  await p.goto('file://'+path.resolve('ict2217-topology-config-builder.html'));
  await p.getByText('Past Q2',{exact:true}).first().click(); await p.waitForTimeout(300);
  await p.selectOption('#rIsp','2'); await p.waitForTimeout(300);
  const out=await p.locator('#rackOut').innerText(); ok(/172\.17\.10\.17/.test(out)&&/129\.126\.142\.32\/29/.test(out),'rack box shows ISP2: '+out.replace(/\n/g,' '));
  const st=await p.evaluate(()=>window.TOOL.state.rack.isp); ok(st==='2','state saved');
  console.log('errors:',errs.length?errs:'none'); if(errs.length) bad++; console.log(bad?('isp2ui: '+bad+' FAILED'):'isp2ui: all ok'); await b.close(); })();
