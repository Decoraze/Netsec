const {chromium}=require('playwright');
(async()=>{ const br=await chromium.launch(); const page=await br.newPage({viewport:{width:1366,height:768}}); page.on('dialog',d=>d.accept()); page.on('pageerror',e=>console.log('ERR',e.message));
  await page.goto('file://'+process.cwd()+'/ict2217-topology-config-builder.html'); await page.click('[data-preset="A3"]'); await page.waitForTimeout(200);
  const pos=async n=>{ const b=await (await page.$('#canvas')).boundingBox(); const d=await page.evaluate(n=>{ const d=window.TOOL.state.devices.find(x=>x.name===n); return {x:d.x,y:d.y}; },n); return {x:b.x+d.x,y:b.y+d.y}; };
  let p=await pos('SW1'); await page.mouse.click(p.x,p.y,{button:'right'}); await page.waitForTimeout(100); await page.screenshot({path:'shots/p-sw1.png'});
  p=await pos('FW1'); await page.mouse.click(p.x,p.y,{button:'right'}); await page.waitForTimeout(100); await page.screenshot({path:'shots/p-fw1.png'});
  p=await pos('R2'); await page.mouse.click(p.x,p.y,{button:'right'}); await page.click('#panel details[data-k="t3"] summary'); await page.click('#panel [data-act="aaa:tac:con"]'); await page.waitForTimeout(100); await page.screenshot({path:'shots/p-r2.png'});
  p=await pos('DSW1'); await page.mouse.click(p.x,p.y,{button:'right'}); await page.waitForTimeout(100); await (await page.$('#panel')).screenshot({path:'shots/p-dsw1.png'});
  p=await pos('PC-B'); await page.mouse.click(p.x,p.y,{button:'right'}); await page.waitForTimeout(100); await (await page.$('#panel')).screenshot({path:'shots/p-pcb.png'});
  // cable picker
  await page.keyboard.press('c'); p=await pos('SW1'); await page.mouse.click(p.x,p.y); await page.waitForTimeout(100); await (await page.$('#canvasWrap')).screenshot({path:'shots/picker.png'}); await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
  for(const t of ['Checks','Table','Demo','Written']){ await page.click('#tabs [data-tab="'+t+'"]'); await page.waitForTimeout(80); await (await page.$('#sOut')).screenshot({path:'shots/tab-'+t+'.png'}); }
  await br.close(); })();
