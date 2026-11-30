const E=require('./engine.js'), fs=require('fs');
const POS={R1:[270,120],DSW1:[270,260],SW2:[270,400],'PC-B':[270,520]};
const st=E.newState(); ['router:R1','l3sw:DSW1','l2sw:SW2','pc:PC-B'].forEach(x=>{const [t,n]=x.split(':');E.addDevice(st,t,POS[n][0],POS[n][1],n);}); const id=n=>E.devByName(st,n).id, g=n=>E.devByName(st,n);
E.addCable(st,id('R1'),'GigabitEthernet0/1/0',id('DSW1'),'GigabitEthernet1/0/24'); E.addCable(st,id('DSW1'),'GigabitEthernet1/0/1',id('SW2'),'GigabitEthernet1/0/24'); E.addCable(st,id('SW2'),'GigabitEthernet1/0/2',id('PC-B'),E.hostPort(st,g('PC-B')));
g('SW2').cfg.ranges=[Object.assign(E.rangeDef(),{ports:'G1/0/2-12',vlan:'30'}),Object.assign(E.rangeDef(),{ports:'G1/0/13-22',vlan:'40'})]; g('R1').cfg.dhcpServer=true; st.opts.ospf=true; st.rack.row=1; st.rack.col='D';
const T='R1 G0/1/0 10.0.0.1 /30\nDSW1 G1/0/24 10.0.0.2 /30\nSW2 G1/0/2-12 VLAN 30 - 192.168.30.1 /24\nSW2 G1/0/13-22 VLAN 40 - 192.168.40.1 /24'; st.table=T; E.run(st); E.applyTable(st,T);
st.baseline=E.snapshot(st);   // what is on the devices now (the OSPF test)
E.addCable(st,id('DSW1'),'GigabitEthernet1/0/2',id('SW2'),'GigabitEthernet1/0/23'); g('DSW1').cfg.ecMode='passive'; g('SW2').cfg.ecMode='active';
const r=g('SW2').cfg.ranges[0]; r.d=Object.assign({},r.d,{starv:true,dai:true});
const R=E.run(st); console.log('WARNS',R.warns.map(w=>w.m));
R.configs.forEach(k=>{ const d=E.diffCfg(st.baseline[k.name]||[],k.lines); console.log('== UPDATE '+k.name+'\n'+d.inc.join('\n')+(d.gone.length?'\n  [no longer in the full config: '+d.gone.join(' | ')+']':'')); });
const html=fs.readFileSync('ict2217-topology-config-builder.html','utf8'); const js='<script>window.addEventListener("load",function(){ setTimeout(function(){ try{ TOOL.set('+JSON.stringify(st).replace(/</g,'\\u003c')+'); document.title="EtherChannel test ready"; }catch(e){ console.log("preload failed",e); } },80); });</script>'; const i=html.lastIndexOf('</body>');
fs.writeFileSync('../ready/ec-ready.html',html.slice(0,i)+js+html.slice(i));
