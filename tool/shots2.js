const {chromium}=require('playwright');
(async()=>{ const br=await chromium.launch(); const page=await br.newPage({viewport:{width:1366,height:768}}); page.on('dialog',d=>d.accept()); page.on('pageerror',e=>console.log('ERR',e.message));
  await page.goto('file://'+process.cwd()+'/ict2217-topology-config-builder.html');
  for(const k of ['A1','A2','A3','B']){ await page.click('[data-preset="'+k+'"]'); await page.waitForTimeout(200); await (await page.$('#canvasWrap')).screenshot({path:'shots/c-'+k+'.png'}); }
  await br.close(); })();
