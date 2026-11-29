const {chromium}=require('playwright'); let fails=0; const ok=(c,m)=>{ if(!c){fails++; console.log('FAIL',m);} };
(async()=>{ const br=await chromium.launch(); const page=await br.newPage({viewport:{width:1366,height:800}}); const errs=[]; page.on('pageerror',e=>errs.push(e.message)); page.on('dialog',d=>d.accept());
 await page.goto('file://'+process.cwd()+'/ict2217-topology-config-builder.html'); await page.click('[data-preset="B"]'); await page.waitForTimeout(200);
 const pos=async n=>{ const b=await (await page.$('#canvas')).boundingBox(); const d=await page.evaluate(n=>{ const d=window.TOOL.state.devices.find(x=>x.name===n); return {x:d.x,y:d.y}; },n); return {x:b.x+d.x,y:b.y+d.y}; };
 let p=await pos('DSW1'); await page.mouse.click(p.x,p.y,{button:'right'}); await page.waitForTimeout(100);
 await page.click('#panel details[data-k="extra"] summary'); await page.click('#panel textarea[data-p="D.cfg.extra"]');
 await page.keyboard.type('ip access-list extended BOB-ONLY\n permit ip host 10.1.1.5 host 10.1.2.70\n deny ip any any\n exit\ninterface Vlan10\n ip access-group BOB-ONLY in\n exit'); await page.waitForTimeout(500);
 const L=await page.evaluate(()=>window.TOOL.result.configs.find(c=>c.name==='DSW1').lines);
 ok(L.includes('ip access-list extended BOB-ONLY')&&L.includes(' ip access-group BOB-ONLY in'),'extra lines in config');
 ok(L.indexOf(' ip access-group BOB-ONLY in')<L.indexOf('end'),'before end');
 ok(await page.evaluate(()=>document.getElementById('bSelect').className==='on'),'typing c in the box did not start cable mode');
 ok(await page.evaluate(()=>window.TOOL.state.devices.length)===10,'no device deleted while typing');
 // stp root + unused vlan with double tagging on SW1
 p=await pos('SW1'); await page.mouse.click(p.x,p.y,{button:'right'}); await page.waitForTimeout(100); await page.click('#panel details[data-k="sww"] summary');
 await page.check('#panel [data-p="D.cfg.dtag"]'); await page.check('#panel [data-p="D.cfg.unusedShut"]'); await page.check('#panel [data-p="D.cfg.stpRoot"]'); await page.waitForTimeout(200);
 const S=await page.evaluate(()=>window.TOOL.result.configs.find(c=>c.name==='SW1').lines);
 ok(S.includes('vlan 999')&&S.includes('vlan 100')&&S.includes(' switchport access vlan 100')&&S.includes(' switchport trunk native vlan 999'),'native 999, unused 100: '+S.filter(l=>/vlan (999|100)|native/.test(l)).join(' ; '));
 ok(S.some(l=>/^spanning-tree vlan .* root primary$/.test(l)),'root primary on SW1');
 ok(errs.length===0,'errors '+errs.join('|')); await br.close(); console.log(fails?fails+' FAILED':'extra: all ok'); })();
