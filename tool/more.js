const E=require('./engine.js'); let fails=0; const ok=(c,m)=>{ if(!c){ fails++; console.log('FAIL',m); } };
const L=(r,n)=>r.configs.find(k=>k.name===n).lines;
// 1 PT mode
let st=E.preset('B'); st.platform='pt'; let r=E.run(st); console.log('## PT FW1\n'+L(r,'FW1').join('\n')); console.log('## PT DSW1 trunk\n'+L(r,'DSW1').filter(l=>/encapsulation|!PT/.test(l)).join('\n'));
ok(!L(r,'FW1').includes(' no switchport'),'PT: no "no switchport"'); ok(!L(r,'FW1').includes('interface Vlan1'),'PT: no Vlan1 clear'); ok(L(r,'FW1').some(l=>/route outside 0.0.0.0 0.0.0.0 192.168.40.102 1/.test(l)),'PT route metric');
// 2 raw appendix A
st=E.preset('A2'); st.rack={mode:'raw',row:1,col:'D',raw:{edge:'172.27.47.9/29',isp:'172.27.47.14',pub:'203.0.113.8/29',pool1:'',pool2:'',stat:''}}; r=E.run(st);
console.log('## RAW R2\n'+L(r,'R2').filter(l=>/172\.27|203\.0|nat/.test(l)).join('\n')); ok(L(r,'R2').includes(' ip address 172.27.47.9 255.255.255.248'),'raw edge ip'); ok(L(r,'R2').includes('ip route 0.0.0.0 0.0.0.0 172.27.47.14'),'raw isp'); ok(L(r,'R2').includes('ip nat inside source static 192.168.50.202 203.0.113.14'),'raw static');
// 3 firewall faces the ISP (no edge router)
st=E.newState(); let f=E.addDevice(st,'fw',300,100), isp=E.addDevice(st,'isp',500,100), pc=E.addDevice(st,'pc',100,100), web=E.addDevice(st,'server',300,250,'Web'); web.cfg.roles.web=true;
E.addCable(st,f.id,'Ethernet1/1',isp.id,'ISP1'); E.addCable(st,f.id,'Ethernet1/2',pc.id,'NIC'); E.addCable(st,f.id,'Ethernet1/3',web.id,'NIC'); st.addr[pc.id+'|NIC']={ip:'10.0.0.10',p:'24'}; st.addr[web.id+'|NIC']={ip:'192.168.50.202',p:'29'};
r=E.run(st); console.log('## FW as edge\n'+L(r,'FW1').join('\n')); r.warns.forEach(w=>console.log('W',w.m)); r.paths.forEach(p=>console.log((p.ok?'OK ':'XX ')+p.from+' -> '+p.to+': '+p.text));
ok(L(r,'FW1').includes(' nat (inside,outside) dynamic interface'),'fw edge nat'); ok(L(r,'FW1').includes(' nat (dmz,outside) static 203.149.210.38'),'fw edge static');
// 4 senior's design: SW2-DSW links as trunks, R1 on an access port in VLAN 30
st=E.preset('A1'); st.cables.forEach(c=>{ const a=st.devices.find(d=>d.id===c.a.dev).name,b=st.devices.find(d=>d.id===c.b.dev).name; if((a==='SW2'&&/DSW/.test(b))||(b==='SW2'&&/DSW/.test(a))) c.mode='trunk'; if(a==='R1'||b==='R1') c.vlan='30'; });
r=E.run(st); console.log('## trunk design SW2\n'+L(r,'SW2').join('\n')); console.log('## trunk design DSW1\n'+L(r,'DSW1').join('\n')); r.warns.forEach(w=>console.log('W',w.m)); r.paths.forEach(p=>console.log((p.ok?'OK ':'XX ')+p.from+' -> '+p.to+': '+p.text));
// 5 assume
st=E.preset('B'); st.addr={}; st.vlans={}; let n=E.assume(st); r=E.run(st); console.log('## assume',n,'warns',r.warns.map(w=>w.m)); r.grid.filter(g=>g.t==='head').forEach(g=>console.log('  ',g.title)); ok(r.paths.every(p=>p.ok),'assume: paths ok');
// 6 detector: this year's wording
st=E.preset('B'); st.devices.forEach(d=>{ if(d.cfg.ranges) d.cfg.ranges.forEach(x=>{ Object.keys(x.d).forEach(k=>x.d[k]=false); }); if(d.cfg.t3) d.cfg.t3.aaa.on=false; });
let d=E.detect(st,'Configure security on SW1 to defend against ARP poisoning attack. Configure security on SW2 to defend against IP and MAC address spoofing attacks. Configure R1 so that console login is authenticated by the TACACS+ server at PC-C. Rack 3B.');
console.log('## detect', d.acts.map(a=>a.label), d.hints); r=E.run(st); ok(E.devByName(st,'SW1').cfg.ranges[0].d.dai,'detect dai'); ok(E.devByName(st,'SW2').cfg.ranges[0].d.ipsgm,'detect ipsgm'); ok(E.devByName(st,'R1').cfg.t3.aaa.on&&E.devByName(st,'R1').cfg.t3.aaa.scope==='con','detect tacacs console'); ok(st.rack.row===3&&st.rack.col==='B','detect rack');
console.log('rack 3B', JSON.stringify(E.appx(st.rack)));
console.log(fails?fails+' FAILED':'more: all ok');
