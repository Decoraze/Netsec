const {chromium}=require('playwright');
(async()=>{ const br=await chromium.launch(); const page=await br.newPage({viewport:{width:1366,height:768}}); page.on('dialog',d=>d.accept()); page.on('pageerror',e=>console.log('ERR',e.message));
  await page.goto('file://'+process.cwd()+'/ict2217-topology-config-builder.html'); await page.click('[data-preset="A3"]'); await page.waitForTimeout(250);
  const pos=async n=>{ const b=await (await page.$('#canvas')).boundingBox(); const d=await page.evaluate(n=>{ const d=window.TOOL.state.devices.find(x=>x.name===n); return {x:d.x,y:d.y}; },n); return {x:b.x+d.x,y:b.y+d.y}; };
  let p=await pos('DSW1'); await page.mouse.click(p.x,p.y,{button:'right'}); await page.waitForTimeout(150); await page.screenshot({path:'shots/n-top.png'});
  await (await page.$('#sOut')).screenshot({path:'shots/n-out.png'});
  await page.click('#tabs [data-tab="Checks"]'); await page.waitForTimeout(100); await (await page.$('#sOut')).screenshot({path:'shots/n-checks.png'});
  await br.close(); })();
