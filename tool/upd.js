const {chromium}=require('playwright'); let fails=0; const ok=(c,m)=>{ if(!c){fails++; console.log('FAIL',m);} };
(async()=>{ const br=await chromium.launch(); const ctx=await br.newContext({viewport:{width:1366,height:800}}); await ctx.grantPermissions(['clipboard-read','clipboard-write']); const page=await ctx.newPage(); const errs=[]; page.on('pageerror',e=>errs.push(e.message)); page.on('dialog',d=>d.accept());
 await page.goto('file://'+process.cwd()+'/ict2217-topology-config-builder.html'); await page.click('[data-preset="A1"]'); await page.waitForTimeout(200);
 for(const n of ['SW1','SW2','DSW1','DSW2','R1']) await page.click(`[data-copy="${n}"]`); await page.waitForTimeout(200);
 ok((await page.textContent('.updbar')).includes('All copied configs are up to date'),'all up to date after copying');
 // add Q2 + Q3 like the user: load A3 state but keep copied marks
 await page.evaluate(()=>{ const E=window.ENG||null; }); 
 const st=await page.evaluate(()=>JSON.parse(JSON.stringify(window.TOOL.state)));
 const a3=await page.evaluate(()=>{ return null; });
 // simulate: tick tracking on DSW1 (a change)
 await page.evaluate(()=>{ window.TOOL.state.opts.track=true; window.TOOL.refresh(); }); await page.waitForTimeout(200);
 const bar=await page.textContent('.updbar'); ok(/To update:.*DSW1/.test(bar),'DSW1 flagged: '+bar);
 const t=await page.evaluate(()=>{ const k=window.TOOL.result.configs.find(c=>c.name==='DSW1'); return document.querySelector('[data-cfg="DSW1"] .upd pre').textContent; }); ok(/track 1/.test(t),'change lines shown: '+t);
 await page.click('[data-copyc="DSW1"]'); await page.waitForTimeout(150); const clip=await page.evaluate(()=>navigator.clipboard.readText()); ok(/^interface|^track/.test(clip)&&/\nend\n$/.test(clip),'copied changes: '+JSON.stringify(clip.slice(0,80)));
 ok(!(await page.textContent('.updbar')).includes('To update'),'after copying changes: up to date');
 ok(errs.length===0,'errors '+errs.join('|')); await br.close(); console.log(fails?fails+' FAILED':'upd: all ok'); })();
