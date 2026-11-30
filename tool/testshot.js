const { chromium } = require('playwright'); const path=require('path');
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1400,height:1000}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
  await p.goto('file://'+path.resolve('ict2217-topology-config-builder.html'));
  await p.getByText('Past Q1+Q2+Q3',{exact:true}).first().click(); await p.waitForTimeout(400);
  await p.locator('[data-tab="Demo"]').click(); await p.waitForTimeout(300);
  await p.locator('#tabDemo').screenshot({path:'demo.png'}); console.log('errors:',errs.length?errs:'none'); await b.close(); })();
