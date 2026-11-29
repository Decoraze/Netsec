const {chromium}=require('playwright');
(async()=>{
  const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1440,height:900}});
  const errs=[]; p.on('pageerror',e=>errs.push('PAGEERR '+e.message)); p.on('console',m=>{ if(m.type()==='error') errs.push('CONSOLE '+m.text()); });
  const reqs=[]; p.on('request',r=>{ if(!r.url().startsWith('file:')&&!r.url().startsWith('blob:')&&!r.url().startsWith('data:')) reqs.push(r.url()); });
  await p.goto('file://'+process.cwd()+'/ict2217-topology-config-builder.html');
  await p.waitForTimeout(300);
  await p.screenshot({path:'shots/empty.png'});
  await p.click('[data-preset="B"]'); await p.waitForTimeout(300);
  await p.screenshot({path:'shots/presetB.png'});
  await p.click('[data-preset="A3"]'); await p.waitForTimeout(300);
  await p.screenshot({path:'shots/presetA3.png',fullPage:true});
  console.log('errors:',errs.length?errs.join('\n'):'none'); console.log('external requests:',reqs.length?reqs:'none');
  await b.close();
})();
