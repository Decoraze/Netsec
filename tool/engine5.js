
/* ================= QUESTION DETECTOR ================= */
function getPath(o,p){ var a=p.split('.'); for(var i=0;i<a.length;i++){ if(o==null) return undefined; o=o[a[i]]; } return o; }
function setPath(o,p,v){ var a=p.split('.'); for(var i=0;i<a.length-1;i++){ if(o[a[i]]==null) o[a[i]]={}; o=o[a[i]]; } o[a[a.length-1]]=v; }
function detect(st,raw){ var acts=[], hints=[], t=String(raw||'').replace(/[–—]/g,'-').replace(/\s+/g,' ');
  t=t.replace(/\bswitch\s?ports\b/gi,'ports').replace(/\b((?:GigabitEthernet|Gi|G)\s?(\d+\/\d+\/)(\d+))\s+to\s+(?:(?:GigabitEthernet|Gi|G)\s?(\d+\/\d+\/))?(\d+)\b(?=[^.;]{0,40}\bvlan\b)/gi,function(all,a,pre,n1,pre2,n2){ return (pre2&&pre2!==pre)||(+n2<=+n1)?all:a+' - '+n2; });
  function esc(s){ return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); }
  var C=analyse(st), m;
  var ment=[]; st.devices.forEach(function(d){ var re=new RegExp('(^|[^A-Za-z0-9])'+esc(d.name)+'(?![A-Za-z0-9])','gi'), x; while((x=re.exec(t))){ ment.push({pos:x.index+x[1].length,d:d}); if(re.lastIndex===x.index) re.lastIndex++; } });
  ment.sort(function(a,b){return a.pos-b.pos;});
  function lastBefore(pos,pred){ var best=null; ment.forEach(function(x){ if(x.pos<pos&&pred(x.d)) best=x.d; }); return best; }
  function nearest(pos,pred,back,fwd){ var best=null, bd=1e9; ment.forEach(function(x){ if(!pred(x.d)) return; var dd=pos-x.pos; if(dd>=0&&dd<=back&&dd<bd){ bd=dd; best=x.d; } else if(dd<0&&-dd<=fwd&&-dd+back<bd){ bd=-dd+back; best=x.d; } }); return best; }
  var anch=[], re1=/(?:security|defen[cs]es?|protection)\s+(?:on|at|in)\s+(?:the\s+)?(?:(?:access\s+|edge\s+|distribution\s+)?(?:switch|router|firewall)\s+)?([A-Za-z][\w-]*)/gi;
  while((m=re1.exec(t))){ var d1=devByName(st,m[1]); if(d1) anch.push({pos:m.index,d:d1}); }
  var re2=/configure\s+([A-Za-z][\w-]*)\s+to\s+(?:defend|prevent|protect|stop|mitigate)/gi; while((m=re2.exec(t))){ var d2=devByName(st,m[1]); if(d2) anch.push({pos:m.index,d:d2}); }
  var re3=/\b(?:and\s+)?on\s+(?:the\s+)?(?:(?:access|edge|distribution)\s+)?(?:switch\s+|router\s+|firewall\s+)?([A-Za-z][\w-]*)\s+to\s+(?:defend|prevent|protect|stop|mitigate)/gi; while((m=re3.exec(t))){ var d3=devByName(st,m[1]); if(d3&&!anch.some(function(a){ return a.d===d3&&Math.abs(a.pos-m.index)<12; })) anch.push({pos:m.index,d:d3}); } anch.sort(function(a,b){return a.pos-b.pos;});
  anch.sort(function(a,b){return a.pos-b.pos;});
  function anchor(pos,pred){ var a=null; anch.forEach(function(x){ if(x.pos<pos) a=x.d; }); return (a&&pred(a))?a:null; }
  function tick(obj,path,val,label){ var old=getPath(obj,path); if(old===val){ acts.push({label:label+' (already set)',undo:null}); return; } setPath(obj,path,val); acts.push({label:label,undo:function(){ setPath(obj,path,old); }}); }
  function only(list){ return list.length===1?list[0]:null; }

  var rk=t.match(/rack\s*(?:no\.?|number)?\s*([1-9])\s*([a-f])(?![\w-])/i);
  var typedA=st.rack.mode==='raw'&&String((st.rack.raw||{}).edge||'').trim();
  if(rk&&typedA){ var lbl=rk[1]+rk[2].toUpperCase(); if(+rk[1]!==+st.rack.row||rk[2].toUpperCase()!==String(st.rack.col).toUpperCase()) { var or0=JSON.parse(JSON.stringify(st.rack)); st.rack.row=+rk[1]; st.rack.col=rk[2].toUpperCase(); acts.push({label:'Rack '+lbl+' noted; your typed Appendix A values are kept',undo:function(){ st.rack=or0; }}); }
    else acts.push({label:'Rack '+lbl+': your typed Appendix A values are kept',undo:null}); }
  else if(rk){ var or=JSON.parse(JSON.stringify(st.rack)); st.rack.mode='formula'; st.rack.row=+rk[1]; st.rack.col=rk[2].toUpperCase(); acts.push({label:'Rack '+rk[1]+rk[2].toUpperCase()+' → Appendix A set',undo:function(){ st.rack=or; }}); }
  else if(/appendix\s+a/i.test(t)) hints.push('Appendix A with no rack named: rack '+st.rack.row+st.rack.col+' is used. Change it in step 3 if needed.');

  // port ranges "any port G1/0/2-11 ... VLAN 10". The switch is the one named next to the range: inside "(VLAN 10, SW1 ports ...)",
  // between the range and its VLAN ("ports X on SW1 (VLAN 10)"), after it in the same sentence ("... (VLAN 20) on access switch SW1"),
  // or just before it ("On SW1 and on SW2, ports X are in VLAN 10"). Only when none of these is found is the last switch named earlier used.
  var PRT='(?:GigabitEthernet|FastEthernet|Ethernet|Gig|Gi|G|Fa|F|Eth|E)\\s?\\d+(?:\\/\\d+)+\\s*-\\s*(?:[A-Za-z]*\\d+\\/)*\\d+';
  var swM=ment.filter(function(x){ return isSwitch(x.d); }), used=[];
  function sentEnd(pos){ var e=t.slice(pos).search(/\.(?:\s|$)/); return e<0?t.length:pos+e; }
  function sentStart(pos){ var s0=t.slice(0,pos).search(/\.\s[^.]*$/); return s0<0?0:s0+2; }
  function addRange(sws,prText,vlan,how){ var pr=parseRange(prText.replace(/\s+/g,'')); if(!pr||!sws.length){ hints.push('Port range '+prText+' = VLAN '+vlan+': add it on the switch by hand.'); return; }
    sws.forEach(function(sw){ var has=(sw.cfg.ranges||[]).some(function(r){ var p2=parseRange(r.ports); return p2&&String(r.vlan)===vlan&&p2.ports.join()===pr.ports.join(); });
      if(has){ acts.push({label:sw.name+': ports '+shortPort(partsText(pr.parts))+' = VLAN '+vlan+' (already set)',undo:null}); return; }
      var r=rangeDef(); r.ports=shortPort(partsText(pr.parts)).replace(/\s/g,''); r.vlan=vlan; sw.cfg.ranges.push(r); acts.push({label:sw.name+': ports '+r.ports+' = VLAN '+vlan,undo:function(){ sw.cfg.ranges=sw.cfg.ranges.filter(function(x){return x!==r;}); }});
      if(how==='guess') hints.push('Ports '+r.ports+' (VLAN '+vlan+') were put on '+sw.name+' because it is the last switch named before them. If the paper means another switch, delete the range there and add it on the right switch.'); }); }
  // 1) "VLAN 10 (SW1 ports G1/0/1-10)" or "VLAN 10 (SITE-A, ports G1/0/2-12 of DSW1)"
  var rp1=new RegExp('vlan\\s*(\\d+)\\s*\\(([^()]{0,40}?)\\bports?\\s+('+PRT+')([^()]{0,40})\\)','gi');
  while((m=rp1.exec(t))){ var a1=m.index, b1=m.index+m[0].length, inP=swM.filter(function(x){ return x.pos>a1&&x.pos<b1; }).map(function(x){return x.d;});
    var sw1=inP.length?[inP[0]]:[]; if(!sw1.length){ var lb=lastBefore(a1,isSwitch); if(lb) sw1=[lb]; }
    addRange(sw1,m[3],m[1],inP.length?'named':'guess'); used.push([a1,b1]); }
  var rr=new RegExp('(?:\\bports?\\s+|\\b(?:or|and)\\s+|,\\s*)('+PRT+')([^.;]{0,90}?)vlan\\s*(\\d+)','gi'), lastC=null;
  while((m=rr.exec(t))){ var mi=m.index, me=m.index+m[0].length; if(used.some(function(u){ return mi>=u[0]&&mi<u[1]; })) { continue; }
    var rStart=m.index+m[0].indexOf(m[1]), rEnd=rStart+m[1].length, sws=[], how='named';
    // a) between the range and its VLAN
    var mid=swM.filter(function(x){ return x.pos>=rEnd&&x.pos<me; }); if(mid.length) sws=[mid[0].d];
    // b) after the VLAN, in the same sentence: "on/of (the) (access|distribution) (switch) SWn"
    if(!sws.length){ var se=sentEnd(me), tail=t.slice(me,se), cut=tail.search(/\bports?\b|\b(?:GigabitEthernet|Gi|G)\s?\d+\/\d+\/\d+|,\s*and\b|;/i); if(cut>=0) tail=tail.slice(0,cut); var om=/\b(?:on|of|at)\s+(?:the\s+)?(?:(?:access|distribution|layer\s*3|l3)\s+)?(?:switch\s+)?([A-Za-z][\w-]*)/gi, y;
      while((y=om.exec(tail))){ var dy=devByName(st,y[1]); if(dy&&isSwitch(dy)){ sws=[dy]; break; } } }
    // c) just before the range: "On SW1 and on SW2, ports ...", "SW1 ports ...", "any port of SW1 ..."
    if(!sws.length){ var ss=Math.max(sentStart(rStart),rStart-45), prevEnd=0; used.forEach(function(u){ if(u[1]<=rStart&&u[1]>prevEnd) prevEnd=u[1]; });
      sws=swM.filter(function(x){ return x.pos>=Math.max(ss,prevEnd)&&x.pos<rStart; }).map(function(x){return x.d;}).filter(function(d,i,a){ return a.indexOf(d)===i; });
      if(!sws.length&&lastC&&lastC.sent===sentStart(rStart)) sws=lastC.sws.slice();   // "On SW1 and on SW2, ports X are in VLAN 10 and ports Y are in VLAN 20"
      if(sws.length) lastC={sent:sentStart(rStart),sws:sws}; }
    if(!sws.length){ how='guess'; var lb2=lastBefore(rStart,isSwitch)||only(st.devices.filter(function(d){return d.type==='l2sw';})); if(lb2) sws=[lb2]; }
    addRange(sws,m[1],m[3],how); used.push([rStart,rEnd]);
    if(rr.lastIndex>rEnd+6) rr.lastIndex=rEnd+6; }

  // Option 82 kept on the snooping switch ("SW1 must go on adding its own information ... do not turn this off"): fix it on the relay
  t.split(/(?<=\.)\s+/).forEach(function(se){ if(!/(?:go\s+on|keep|continue)\s+(?:adding|inserting|to\s+add|to\s+insert)[^.]{0,40}(?:own\s+information|option\s*82|information)|option\s*82[^.]{0,40}(?:must\s+not|should\s+not|do\s+not)\s+(?:be\s+)?(?:turn|disabl|remov|switch)/i.test(se)) return;
    var sw=null; swM.forEach(function(x){ if(!sw&&se.indexOf(x.d.name)>=0) sw=x.d; }); if(!sw) sw=only(st.devices.filter(function(d){ return d.type==='l2sw'&&(d.cfg.ranges||[]).length; }));
    if(sw) tick(sw.cfg,'opt82','relay',sw.name+': option 82 kept; the relay trusts it (ip dhcp relay information trust-all)'); else hints.push('Option 82 must stay on the access switch: set "Option 82" to "keep it" in that switch\'s options.'); });
  // NAT without overload ("one host per public address", "an address is not shared")
  if(/one\s+(?:inside\s+)?(?:host|user|pc)\s+per\s+(?:public\s+)?(?:ip\s+)?address|address\s+is\s+not\s+shared|without\s+(?:overload|port\s+address\s+translation|pat)\b/i.test(t)){ var Rno=C.edges.filter(function(d){return d.type==='router';})[0]||only(st.devices.filter(function(d){return d.type==='router';})); if(Rno) tick(Rno.cfg,'natNoOverload',true,Rno.name+' → NAT without overload (one host per public address)'); else hints.push('NAT without overload: tick it on the edge router.'); }
  // NAT pool size from the question ("NAT pool overload with all the usable addresses" / "the first five usable addresses of the public block")
  (function(){ var se=t.split(/\.\s+/).filter(function(x){ return /\bnat\b|\bpool\b|public\s+ip/i.test(x); }).join('. '), W={one:1,two:2,three:3,four:4,five:5,six:6};
    var ma=/\ball\s+(?:of\s+)?(?:the\s+)?(?:\d+\s+)?usable\s+(?:public\s+)?(?:ip\s+)?addresses/i.exec(se), mf=/\bfirst\s+(\d|one|two|three|four|five|six)\s+usable\s+(?:public\s+)?(?:ip\s+)?addresses/i.exec(se);
    if(ma) tick(st.rack,'poolUse','all','NAT pool: all the usable addresses of the public block');
    else if(mf){ var nn=String(W[mf[1].toLowerCase()]||+mf[1]); tick(st.rack,'poolUse',nn,'NAT pool: the first '+nn+' usable addresses of the public block'); } })();
  // STP bridge priority ("DSW1 must be the root bridge ... with bridge priority 4096")
  (function(){ var re9=/[^.]*?(?:bridge\s+)?priority\s+(\d{1,5})[^.]*/gi, pm=null, x9; while((x9=re9.exec(t))){ if(/root|spanning|stp|bridge/i.test(x9[0])&&!/hsrp|standby|active\s+gateway/i.test(x9[0])){ pm=x9; break; } } if(!pm) return; var d0=null; swM.forEach(function(x){ if(!d0&&pm[0].indexOf(x.d.name)>=0) d0=x.d; }); if(d0) tick(d0.cfg,'stpPrio',pm[1],d0.name+': STP priority '+pm[1]); else hints.push('STP priority '+pm[1]+': type it in the root switch\'s "STP priority number" box.'); })();
  // NetFlow export source ("the exports of R1 must carry the address of R1 G0/0/0 as their source")
  (function(){ var nm=/[^.]*(?:export|netflow|flow)[^.]*?(?:source|from)[^.]*/i.exec(t); if(!nm) return; var pm2=nm[0].match(/\b(G(?:i(?:gabitEthernet)?)?\s?\d+\/\d+\/\d+)\b/i); if(!pm2) return; var dn=null; st.devices.forEach(function(d){ if(!dn&&(d.type==='router'||isSwitch(d))&&new RegExp('\\b'+esc(d.name)+'\\b').test(nm[0])) dn=d; });
    if(dn&&dn.cfg.t3&&dn.cfg.t3.netflow){ tick(dn.cfg,'t3.netflow.src',expandPort(pm2[1].replace(/\s/g,'')),dn.name+': NetFlow export source '+pm2[1]); } })();

  // NTP key number and key text: "MD5 authentication with key number 5 and key string NTP6E", "key 1 SUPERSECRET"
  t.split(/(?<=\.)\s+/).forEach(function(se){ if(!/\bntp\b|clock|\btime\b/i.test(se)) return; var km=se.match(/\bkey\s*(?:number|id|no\.?)?\s*(\d{1,5})\b(?:,?\s+(?!and\b|with\b|for\b|on\b|to\b|is\b|as\b|the\b|string\b|text\b|md5\b|key\b|named\b|called\b|on\b|between\b|must\b|should\b)["']?([A-Za-z0-9!@#$%^&*_\-]{3,})["']?)?/i), ks=se.match(/(?:key\s+string|key\s+text|string|password|named|called)\s+(?:of\s+|is\s+)?["']?([A-Za-z0-9!@#$%^&*_\-]{3,})["']?/i);
    if(km&&String(st.secrets.ntpKeyId||'1')!==km[1]){ var o1=st.secrets.ntpKeyId; st.secrets.ntpKeyId=km[1]; acts.push({label:'NTP key number '+km[1],undo:function(){ st.secrets.ntpKeyId=o1; }}); }
    var kx=se.match(/\b(?:authentication\s+)?key\s+(?!(?:number|id|no|string|text|chain|and|with|for|on|to|is|as|the|of|that|in|md5|sha\w*|authenticat\w*|password|must|should|will|be|value|named|called|used|between|from)\b)["']?([A-Za-z][A-Za-z0-9!@#$%^&*_\-]{2,})["']?/i);
    var kt=(ks&&ks[1])||(km&&km[2])||(kx&&kx[1]); if(kt&&st.secrets.ntpKey!==kt){ var o2=st.secrets.ntpKey; st.secrets.ntpKey=kt; acts.push({label:'NTP key text '+kt,undo:function(){ st.secrets.ntpKey=o2; }}); } });

  // DHCP addresses the paper keeps out of the pool: "the addresses 192.168.20.1 to 192.168.20.50 are kept for fixed hosts",
  // "the first 30 IP addresses of each of these two VLANs are not handed out", ".250 - .254 are excluded"
  (function(){ var KEEP=/exclud|reserv|\bkept\b|\bkeep\b|not\s+(?:be\s+)?(?:handed|leased|assigned|given|allocated|issued|used)|must\s+not\s+(?:hand|lease|give|assign)|fixed\s+(?:ip\s+)?address|static/i;
    var sents=t.split(/(?<=\.)\s+(?=[A-Z0-9])/), off=0, prevV=[];
    function vlansIn(x){ var r=[], y, re=/vlan\s*(\d{1,4})/gi; while((y=re.exec(x))) if(r.indexOf(y[1])<0) r.push(y[1]); return r; }
    function allV(){ var r=[]; st.devices.forEach(function(d){ (d.cfg.ranges||[]).forEach(function(g){ if(r.indexOf(String(g.vlan))<0) r.push(String(g.vlan)); }); }); return r; }
    function put(v,item){ var vi=st.vlans[v]=st.vlans[v]||{}, old=vi.excl, cur=String(old||'').split(/[,;]+/).map(function(x){return x.trim();}).filter(Boolean); if(cur.indexOf(item)>=0){ acts.push({label:'VLAN '+v+': DHCP keeps out '+item+' (already set)',undo:null}); return; }
      cur.push(item); vi.excl=cur.join(', '); acts.push({label:'VLAN '+v+': DHCP keeps out '+item,undo:function(){ if(old===undefined) delete vi.excl; else vi.excl=old; }}); }
    sents.forEach(function(se){ var vs=vlansIn(se); if(KEEP.test(se)){ var y, rr2=/(\d+\.\d+\.\d+\.\d+)\s*(?:-|to|through|until)\s*(\d+\.\d+\.\d+\.\d+)/gi, hitAny=false;
        while((y=rr2.exec(se))){ var a=ip2n(y[1]), b=ip2n(y[2]); if(a===null||b===null||b<a||b-a>4096) continue; hitAny=true;
          var v=null; Object.keys(st.vlans||{}).forEach(function(k){ var g=st.vlans[k]||{}, c=parseCidr(String(g.gw||'')+'/'+String(g.prefix||'')); if(c&&a>=c.netn&&b<=c.bcn) v=k; });
          if(!v&&vs.length===1) v=vs[0];
          if(v) put(v,y[1]+'-'+y[2]); else { st.exclPending=(st.exclPending||[]).filter(function(x){ return !(x.a===y[1]&&x.b===y[2]); }); st.exclPending.push({a:y[1],b:y[2]}); acts.push({label:'DHCP keeps out '+y[1]+' - '+y[2]+' (in whichever pool holds them)',undo:null}); } }
        var fm=se.match(/\b(first|last)\s+(\d{1,4})\s+(?:usable\s+)?(?:ip\s+)?(?:host\s+)?addresses/i);
        if(fm&&!hitAny){ var tv=vs.length?vs:(/\b(each|every|all|both)\b/i.test(se)?(prevV.length?prevV:allV()):[]); if(!tv.length) tv=allV().length===1?allV():[];
          if(tv.length) tv.forEach(function(v){ put(v,fm[1].toLowerCase()+' '+fm[2]); }); else hints.push('The paper keeps the '+fm[1].toLowerCase()+' '+fm[2]+' addresses out of DHCP: type "'+fm[1].toLowerCase()+' '+fm[2]+'" in the VLAN\'s "DHCP keep out" box on the Addresses step.'); } }
      if(vs.length) prevV=vs; });
  })();

  // roles
  var rd=/([A-Za-z][\w-]*)\s+(?:is\s+to\s+(?:function|act|serve)|functions|acts|serves|will\s+(?:function|act|serve))\s+as\s+(?:an?\s+|the\s+)?dhcp\s+server|([A-Za-z][\w-]*)\s+is\s+the\s+dhcp\s+server|dhcp\s+server\s+(?:running\s+|hosted\s+)?(?:at|on)\s+(?:the\s+)?(?:router\s+|server\s+)?([A-Za-z][\w-]*)/gi, seenD={};
  while((m=rd.exec(t))){ var dd=devByName(st,m[1]||m[2]||m[3]); if(!dd||seenD[dd.id]) continue; seenD[dd.id]=1; if(dd.type==='router'||dd.type==='l3sw') tick(dd.cfg,'dhcpServer',true,dd.name+' = DHCP server'); else if(isHost(dd)) tick(dd.cfg,'roles.dhcp',true,dd.name+' = DHCP server'); }
  /* "R1 is the edge router towards the ISP and functions as DHCP server", "DSW1 is the gateway and the DHCP server for both VLANs": the sentence's subject */
  t.split(/(?<=\.)\s+/).forEach(function(se){ var ph=/(?:functions?|acts?|serves?|is\s+to\s+(?:function|act|serve))\s+as\s+(?:an?\s+|the\s+)?dhcp\s+server|\band\s+(?:also\s+)?(?:the\s+|a\s+)?dhcp\s+server\b|\bis\s+(?:also\s+)?(?:the\s+|a\s+)?dhcp\s+server\b/i.exec(se); if(!ph) return;
    var first=null, bestPos=-1; st.devices.forEach(function(d){ if(!(d.type==='router'||d.type==='l3sw'||(isHost(d)&&d.type!=='attacker'))) return; var re=new RegExp('(^|[^A-Za-z0-9])'+esc(d.name)+'(?![A-Za-z0-9])','gi'), x; while((x=re.exec(se))){ if(x.index<ph.index&&x.index>bestPos){ bestPos=x.index; first=d; } if(re.lastIndex===x.index) re.lastIndex++; } });
    if(!first||seenD[first.id]) return; seenD[first.id]=1; if(first.type==='router'||first.type==='l3sw') tick(first.cfg,'dhcpServer',true,first.name+' = DHCP server'); else if(isHost(first)) tick(first.cfg,'roles.dhcp',true,first.name+' = DHCP server'); });
  var rp=/dhcp\s+pools?\s+on\s+(?:the\s+)?(?:router\s+)?([A-Za-z][\w-]*)/gi; while((m=rp.exec(t))){ var dp=devByName(st,m[1]); if(dp&&!seenD[dp.id]&&(dp.type==='router'||dp.type==='l3sw')){ seenD[dp.id]=1; tick(dp.cfg,'dhcpServer',true,dp.name+' = DHCP server'); } }
  var rv=/recover\w*(?:\s+(?:automatically|by\s+itself|itself|on\s+its\s+own|again))?\s+(?:after|in|within)\s+(\d+)\s*(?:s\b|sec|seconds)/i.exec(t); if(rv){ var swr=anchor(rv.index,isSwitch)||lastBefore(rv.index,isSwitch)||only(st.devices.filter(function(d){return d.type==='l2sw';})); if(swr) tick(swr.cfg,'errSec',String(rv[1]),swr.name+': auto-recover after '+rv[1]+' s'); else hints.push('Auto recovery after '+rv[1]+' s: type '+rv[1]+' in "Auto-recover after (s)" on the switch.'); }
  var rsu=/[^.]*(?:port\s+(?:must|should|is\s+to)\s+(?:stay|remain)\s+(?:up|enabled)|(?:must|should)\s+not\s+(?:be\s+)?shut\s*down|without\s+shutting|port\s+stays\s+up)[^.]*/i.exec(t);
  if(rsu&&t.split(/\.\s+/).some(function(se){ return se.indexOf(rsu[0].trim().slice(0,30))<0&&/\bmac\b/i.test(se)&&/(?:should|must|will|is\s+to)\s+be\s+shut\s*down|shuts?\s+(?:the\s+)?port\s+down/i.test(se); })){ hints.push('The paper wants some ports shut down and others kept up on a violation. The tool has one port security violation mode per switch: set it for the bigger range, and type the other range\'s "switchport port-security violation ..." line by hand.'); rsu=null; }
  function swBefore(pos,win){ var a=Math.max(0,pos-(win||140)), seg=t.slice(a,pos), best=null, bi=-1; st.devices.forEach(function(d){ if(!isSwitch(d)) return; var re=new RegExp('(^|[^\\w-])'+d.name.replace(/[-]/g,'\\-')+'(?![\\w-])','gi'), mx; while((mx=re.exec(seg))){ if(mx.index>bi){ bi=mx.index; best=d; } } }); return best; }
  if(rsu){ var vio=/\blog/i.test(rsu[0])?'restrict':'protect', kw0=rsu[0].search(/port\s+(?:must|should|is\s+to)\s+(?:stay|remain)|must\s+not\s+(?:be\s+)?shut|without\s+shutting|port\s+stays\s+up/i), sws2=swBefore(rsu.index+(kw0<0?0:kw0),160)||anchor(rsu.index,isSwitch)||lastBefore(rsu.index+rsu[0].length,isSwitch)||only(st.devices.filter(function(d){return d.type==='l2sw';}));
    if(sws2) tick(sws2.cfg,'psViol',vio,sws2.name+': port security violation '+vio+' (port stays up'+(vio==='restrict'?', drop + log':', drop only')+')'); else hints.push('"Port stays up": set port security violation to '+vio+' on the switch.'); }
  var rw=/web\s+server\s+(?:hosted\s+|running\s+)?(?:at|on)\s+(?:the\s+)?([A-Za-z][\w-]*)/gi, seenW={};
  while((m=rw.exec(t))){ var dw=devByName(st,m[1]); if(dw&&isHost(dw)&&!seenW[dw.id]){ seenW[dw.id]=1; tick(dw.cfg,'roles.web',true,dw.name+' = web server (reachable from outside)'); } }
  if(!Object.keys(seenW).length&&t.split(/\.\s+/).some(function(se){ return /(?:visit|access|reach|browse\s+to|open)\s+(?:the\s+)?web\s*(?:server|page|site)\b/i.test(se)&&/\bexternal|\binternet\b|\boutside\b|\bpublic\b/i.test(se); })&&!st.devices.some(function(d){ return d.cfg&&d.cfg.roles&&d.cfg.roles.web; })){
    var wc=st.devices.filter(function(d){ return isHost(d)&&/web|www/i.test(d.name); }); if(!wc.length) wc=st.devices.filter(function(d){ return d.type==='server'; });
    if(wc.length===1) tick(wc[0].cfg,'roles.web',true,wc[0].name+' = web server (reachable from outside)'); else hints.push('Web server: tick the Web role on the right PC or server by hand.'); }

  // attacks
  var work=t.toLowerCase(), found=[];
  function scan(re,kind){ var x; re.lastIndex=0; while((x=re.exec(work))){ found.push({pos:x.index,end:x.index+x[0].length,kind:kind}); work=work.slice(0,x.index)+new Array(x[0].length+1).join('#')+work.slice(x.index+x[0].length); } }
  scan(/ip\s+(?:add\w*\s+)?and\s+mac\s+(?:add\w*\s+)?spoof\w*|mac\s+(?:add\w*\s+)?and\s+ip\s+(?:add\w*\s+)?spoof\w*|mac\s+(?:add\w*\s+)?spoof\w*/g,'ipsgm');
  scan(/spoof\w*\s+(?:source\s+)?(?:ip\s+)?add\w*[^.#]{0,40}?from\s+the\s+internet|(?:ip\s+)?(?:add\w*\s+)?spoof\w*[^.#]{0,60}?from\s+the\s+internet/g,'spoofin');
  scan(/ip\s+(?:add\w*\s+)?spoof\w*[^.#]{0,60}?to\s+the\s+internet/g,'spoofout');
  scan(/spoof\w*\s+(?:source\s+)?(?:ip\s+)?add\w*[^.#]{0,40}?(?:out\s+)?to\s+the\s+internet/g,'spoofout');
  scan(/spoof\w*\s+ip\s+add\w*[^.#]{0,40}?to\s+the\s+internet/g,'spoofout');
  scan(/without\s+(?:the\s+)?(?:use\s+of\s+)?nat\b|no\s+nat\s+is\s+(?:used|allowed)/g,'nonat'); scan(/\bisp\s*2\b/g,'isp2');
  scan(/ip\s+(?:add\w*\s+)?spoof\w*/g,'ipsg');
  scan(/dhcp\s+starvation/g,'starv'); scan(/rogue\s+dhcp|dhcp\s+(?:server\s+)?spoof\w*/g,'rogue'); scan(/arp\s+(?:poison\w*|spoof\w*)/g,'dai');
  scan(/mac\s+(?:add\w*\s+)?(?:table\s+)?flood\w*|cam\s+(?:table\s+)?overflow/g,'mac'); scan(/switch\s+spoof\w*|\bdtp\b|vlan\s+hopping/g,'dtp'); scan(/double[\s-]*tagg?\w*/g,'dtag');
  scan(/\bstp\b[^.#]{0,20}attack|bpdu|root\s+bridge\s+attack|spanning[\s-]tree[^.#]{0,20}attack/g,'bpdu');
  scan(/slowloris|slow\s+http/g,'slow'); scan(/syn\s+flood\w*/g,'syn'); scan(/ping\s+sweep\w*(?:\s+and\s+port\s+scan\w*)?|port\s+scan\w*/g,'scan'); scan(/smurf|directed[\s-]broadcast|amplification/g,'smurf');
  found.sort(function(a,b){return a.pos-b.pos;}); var defSw={};
  var L2N={ipsgm:'IP + MAC spoofing',ipsg:'IP spoofing',starv:'DHCP starvation',rogue:'Rogue DHCP',dai:'ARP poisoning (DAI)',mac:'MAC flooding',dtp:'Switch spoofing (DTP)',bpdu:'STP / BPDU guard'};
  var fws=st.devices.filter(function(d){return d.type==='fw';}), rts=st.devices.filter(function(d){return d.type==='router';});
  found.forEach(function(f,i){ var nextPos=(found[i+1]?found[i+1].pos:t.length), tail=t.slice(f.end,Math.min(nextPos,f.end+80)), vm=tail.match(/(?:on|in|for)\s+vlan\s*(\d+)/i), vlan=vm?vm[1]:null;
    if(L2N[f.kind]){ /* "DHCP starvation attack on SW1": the switch named right after the attack wins */
      var tm=tail.match(/^\s*(?:server\s+)?(?:attacks?\s+)?(?:on|at|in|of)\s+(?:(?:every|all|each|any)\s+(?:of\s+the\s+)?)?(?:(?:PC|access|user|host|edge)\s+)?(?:ports?\s+)?(?:(?:of|on)\s+)?(?:the\s+)?(?:(?:access\s+)?switch(?:es)?\s+)?([A-Za-z][\w-]*(?:\s*(?:,|and)\s*[A-Za-z][\w-]*)*)/i);
      var tsws=tm?tm[1].split(/\s*(?:,|\band\b)\s*/i).map(function(n){ return devByName(st,n); }).filter(function(x,i,a){ return x&&isSwitch(x)&&a.indexOf(x)===i; }):[], tsw=tsws[0]||null;
      if(tsws.length>1){ tsws.forEach(function(sx){ var rx=(sx.cfg.ranges||[]).filter(function(r){return !vlan||String(r.vlan)===vlan;}); if(!rx.length){ hints.push(sx.name+' has no port range'+(vlan?' in VLAN '+vlan:'')+' yet: add the range, then press Detect again ('+L2N[f.kind]+').'); return; } rx.forEach(function(r){ tick(r.d,f.kind,true,sx.name+' / VLAN '+r.vlan+' → '+L2N[f.kind]); }); defSw[sx.id]=sx; }); return; }
      var sw=tsw||anchor(f.pos,isSwitch), cand=st.devices.filter(function(d){ return isSwitch(d)&&(d.cfg.ranges||[]).some(function(r){return !vlan||String(r.vlan)===vlan;}); });
      if(!sw) sw=only(cand); if(!sw){ hints.push(L2N[f.kind]+(vlan?' on VLAN '+vlan:'')+': tick it on the right switch range by hand.'); return; }
      var rs=(sw.cfg.ranges||[]).filter(function(r){return !vlan||String(r.vlan)===vlan;});
      /* the sentence names ports ("MAC flooding attack on any port G1/0/2 - 12"): tick only the ranges that hold those ports */
      var pm3=tail.match(new RegExp('\\bports?\\s+(?:G1\\/0\\/\\d+\\s*-\\s*(?:G1\\/0\\/)?\\d+|'+PRT+'|(?:GigabitEthernet|Gi|G)\\s?\\d+\\/\\d+\\/\\d+)','i'));
      if(pm3){ var want=parseRange(pm3[0].replace(/^ports?\s+/i,'').replace(/\s+/g,'')); if(want&&!want.bad){ var rs2=rs.filter(function(r){ var pr=parseRange(r.ports); return pr&&pr.ports.some(function(p){ return want.ports.indexOf(p)>=0; }); }); if(rs2.length) rs=rs2; } } if(!rs.length){ hints.push(sw.name+' has no port range'+(vlan?' in VLAN '+vlan:'')+' yet: add the range, then press Detect again ('+L2N[f.kind]+').'); return; }
      rs.forEach(function(r){ tick(r.d,f.kind,true,sw.name+' / VLAN '+r.vlan+' → '+L2N[f.kind]); }); defSw[sw.id]=sw; return; }
    if(f.kind==='dtag'){ var s2=anchor(f.pos,isSwitch)||only(st.devices.filter(function(d){return d.type==='l2sw'&&(d.cfg.ranges||[]).length;}))||st.devices.filter(function(d){return d.type==='l2sw'&&(d.cfg.ranges||[]).length;})[0]||null; var nvm=t.slice(f.pos,Math.min(t.length,f.end+120)).match(/native\s+vlan\s*(\d{1,4})/i); if(s2&&nvm&&nvm[1]!=='999') tick(s2.cfg,'nativeVlan',nvm[1],s2.name+': native VLAN '+nvm[1]); if(s2) tick(s2.cfg,'dtag',true,s2.name+' → Double tagging (native VLAN 999 on all trunks)'); else hints.push('Double tagging: tick it on a switch by hand.'); return; }
    if(f.kind==='slow'||f.kind==='syn'){ var F=anchor(f.pos,function(d){return d.type==='fw';})||only(fws); if(F) tick(F.cfg,f.kind,true,F.name+' → '+(f.kind==='slow'?'Slowloris':'TCP SYN flood')+' defence'); else hints.push((f.kind==='slow'?'Slowloris':'SYN flood')+': add a firewall, then tick it.'); return; }
    if(f.kind==='scan'){ var ar=anchor(f.pos,function(d){return d.type==='router';}), F2=anchor(f.pos,function(d){return d.type==='fw';})||(!ar?only(fws):null);
      if(ar) tick(ar.cfg,'edgeIn',true,ar.name+' → Ping sweep / port scan (EDGE-IN)'); else if(F2) tick(F2.cfg,'scan',true,F2.name+' → Ping sweep / port scan defence'); else { var e0=C.edges.filter(function(d){return d.type==='router';})[0]||only(rts); if(e0) tick(e0.cfg,'edgeIn',true,e0.name+' → Ping sweep / port scan (EDGE-IN)'); else hints.push('Ping sweep / port scan: tick it on the firewall or edge router.'); } return; }
    if(f.kind==='nonat'){ var Rn=C.edges.filter(function(d){return d.type==='router';})[0]||anchor(f.pos,function(d){return d.type==='router';})||only(rts); if(Rn) tick(Rn.cfg,'noNat',true,Rn.name+' → No NAT (inside hosts use the public block)'); else hints.push('"Without NAT": right-click the edge router and tick No NAT.'); return; }
    if(f.kind==='isp2'){ if(st.rack.mode!=='raw') tick(st.rack,'isp','2','Appendix A → ISP2 (second ID port)'); else hints.push('ISP2: type the ISP2 values in the typed Appendix A boxes.'); return; }
    if(f.kind==='spoofin'){ var Ri=anchor(f.pos,function(d){return d.type==='router';})||C.edges.filter(function(d){return d.type==='router';})[0]||only(rts); if(Ri) tick(Ri.cfg,'bogonIn',true,Ri.name+' → Spoofed sources from the Internet (bogon list in on the ISP port)'); else hints.push('Spoofed sources from the Internet: tick the bogon list on the edge router.'); return; }
    if(f.kind==='spoofout'){ var R=anchor(f.pos,function(d){return d.type==='router';})||C.edges.filter(function(d){return d.type==='router';})[0]||only(rts); if(R) tick(R.cfg,'antiSpoof',true,R.name+' → IP spoofing out to the Internet (ANTI-SPOOF)'); else hints.push('IP spoofing out to the Internet: tick ANTI-SPOOF on the edge router.'); return; }
    if(f.kind==='smurf'){ var R2=anchor(f.pos,function(d){return d.type==='router';})||only(rts); if(R2) tick(R2.cfg,'smurf',true,R2.name+' → Smurf defence (no ip directed-broadcast)'); else hints.push('Smurf: tick it on the router by hand.'); return; } });

  // AAA / SSH
  var ra=/tacacs\+?|radius/gi, aaaDev={};
  while((m=ra.exec(t))){ var dA=nearest(m.index,isCfg,200,90)||only(st.devices.filter(isCfg)); if(!dA){ hints.push(m[0]+' mentioned: tick AAA on the device by hand.'); continue; }
    var a=(aaaDev[dA.id]=aaaDev[dA.id]||{d:dA,tac:false,rad:false,pos:m.index}); if(/tacacs/i.test(m[0])) a.tac=true; else a.rad=true; }
  Object.keys(aaaDev).forEach(function(id){ var a=aaaDev[id], win=t.slice(Math.max(0,a.pos-140),a.pos+160).toLowerCase(), con=/console/.test(win), vty=/\bssh\b|\bvty\b|telnet|remote/.test(win), scope=(con&&!vty)?'con':(vty&&!con)?'vty':'all', srv=(a.tac&&a.rad)?'both':a.rad?'rad':'tac', o=JSON.parse(JSON.stringify(a.d.cfg.t3.aaa));
    var same=!!(o.on&&o.srv===srv&&o.scope===scope); a.d.cfg.t3.aaa.on=true; a.d.cfg.t3.aaa.srv=srv; a.d.cfg.t3.aaa.scope=scope;
    acts.push({label:a.d.name+' → '+(srv==='both'?'TACACS+ then RADIUS':srv==='rad'?'RADIUS':'TACACS+')+', '+(scope==='con'?'console only':scope==='vty'?'vty (SSH) only':'console + vty')+(same?' (already set)':''),undo:same?null:function(){ a.d.cfg.t3.aaa=o; }}); });
  (function(){ var rk=/(tacacs\+?|radius)[^.]{0,160}?\b(?:shared\s+)?(?:secret\s+)?key\s+(?:of\s+|is\s+)?["']?([A-Za-z0-9!@#$%^&*_\-]{4,})/gi, x;
    while((x=rk.exec(t))){ var isR=/radius/i.test(x[1]); tick(st.secrets,isR?'radKey':'tacKey',x[2],(isR?'RADIUS':'TACACS+')+' key '+x[2]); }
    var rh=/(tacacs\+?|radius)\s+server\s+(?:(?:is\s+)?(?:running|hosted|located)\s+)?(?:at|on)\s+(?:the\s+)?([A-Za-z][\w-]*)(\s+server)?/gi;
    while((x=rh.exec(t))){ var role=/radius/i.test(x[1])?'radius':'tacacs', hd=devByName(st,x[2]+(x[3]||''))||devByName(st,x[2]);
      if(!hd&&/^web$/i.test(x[2])) hd=st.devices.filter(function(d){ return d.cfg&&d.cfg.roles&&d.cfg.roles.web; })[0]||null;
      if(hd&&isHost(hd)) tick(hd.cfg,'roles.'+role,true,hd.name+' = '+(role==='radius'?'RADIUS':'TACACS+')+' server'); else hints.push((role==='radius'?'RADIUS':'TACACS+')+' server: tick its role on the right PC or server by hand.'); } })();
  var rs2=/\bssh\b|secure\s+remote\s+(?:access|management)/gi, sshSeen={};
  while((m=rs2.exec(t))){ var dS=nearest(m.index,isCfg,160,90); if(dS&&!sshSeen[dS.id]){ sshSeen[dS.id]=1; tick(dS.cfg,'t3.ssh.on',true,dS.name+' → SSH'); } }
  if(/redundan|is down|cable[^.]{0,30}(?:pull|remov|unplug|disconnect)/i.test(t)) hints.push('Redundancy: the tool ticks it by itself when two L3 switches share the VLANs or the switches form a loop.');
  if(/surf the internet|access the internet|reach the internet/i.test(t)) hints.push('Internet access: NAT and routes are written automatically once an ISP is cabled to the edge device.');
  if(/syslog|\bntp\b|netflow|parser view|privilege level|out-of-band|\bvrf\b/i.test(t)) hints.push('Syslog / NTP / NetFlow / views / privilege / VRF mentioned: tick them under Topic 3 on the device.');
  /* "PC-B must not be able to access the Internet", "PCs in VLAN 40 cannot access the Internet", "PC-A can access the Internet but PC-B cannot":
     only when the subject stands right before the negation and the verb is followed by "the Internet" */
  (function(){ var SUBJ="((?:PCs?|hosts?|users?)\\s+(?:in|on|of)\\s+VLAN\\s*\\d+|VLAN\\s*\\d+(?:\\s+(?:PCs?|hosts?|users?))?|[A-Za-z][\\w-]*\\d[\\w-]*|[A-Za-z]+-[A-Za-z0-9][\\w-]*)";
    var NEG="(?:must\\s+not|cannot|can\\s+not|can't|should\\s+not|shall\\s+not|may\\s+not|(?:is|are)\\s+not\\s+(?:allowed|permitted|able)\\s+to|(?:is|are)\\s+(?:blocked|denied|prevented)\\s+from|(?:is|are)\\s+unable\\s+to)";
    var VERB="(?:be\\s+able\\s+to\\s+)?(?:access(?:ing)?|reach(?:ing)?|brows(?:e|ing)|surf(?:ing)?|us(?:e|ing)|connect(?:ing)?\\s+to|go(?:ing)?\\s+out\\s+to)\\s+(?:the\\s+)?internet\\b(?!\\s+(?:with|using|unless|without|through|via|except|by|if|when)\\b)";
    var SUBJI="(?:"+SUBJ.slice(1,-1)+")", SUBJ2="("+SUBJI+"(?:\\s*(?:,|and)\\s*"+SUBJI+")*)";
    var re1=new RegExp(SUBJ2+"\\s+"+NEG+"\\s+"+VERB,"gi"), re2=new RegExp("\\b(?:access|reach|browse|use)\\s+(?:the\\s+)?internet\\b[^.;]{0,60}?\\b(?:but|while|whereas)\\s+"+SUBJ2+"\\s+(?:is\\s+not|are\\s+not|isn't|aren't|cannot|can't|can\\s+not|must\\s+not|does\\s+not|do\\s+not|should\\s+not)(?:\\s+(?:be\\s+)?(?:able|allowed|permitted)(?:\\s+to)?)?\\s*(?=[.;,)]|$)","gi"), mm, subs=[];
    function split(x){ return x.split(/\s*(?:,|\band\b)\s*/i).filter(function(y){ return y&&y.trim(); }); }
    while((mm=re1.exec(t))) subs=subs.concat(split(mm[1])); while((mm=re2.exec(t))) subs=subs.concat(split(mm[1]));
    var re3=new RegExp("\\b(?:block|prevent|stop|bar|deny)\\s+"+SUBJ2+"\\s+from\\s+(?:accessing|reaching|using|browsing)\\s+(?:the\\s+)?internet\\b(?!\\s+(?:with|using|unless|without|through|via|except|by|if|when)\\b)","gi"); while((mm=re3.exec(t))) subs=subs.concat(split(mm[1]));
    if(!subs.length&&/\binternet\b/i.test(t)&&/\bbut\s+not\s+(?:to\s+)?(?:the\s+)?internet\b|\bno\s+(?:internet\s+access|access\s+to\s+the\s+internet)\b|\bdenied\s+(?:internet\s+access|access\s+to\s+the\s+internet)\b|\bblocked\s+from\s+(?:the\s+)?internet\b|\bwithout\s+internet\s+access\b/i.test(t)) hints.push('Some PC may be barred from the Internet: if so, tick "No Internet for this VLAN" on its port range (or "No Internet" on a fixed-address PC).');
    function hostRange(h){ var hit=null; st.cables.forEach(function(c){ if(hit) return; var me=c.a.dev===h.id?c.a:(c.b.dev===h.id?c.b:null), ot=me===c.a?c.b:c.a; if(!me) return; var sw=st.devices.filter(function(x){return x.id===ot.dev;})[0]; if(!sw||!isSwitch(sw)) return;
        (sw.cfg.ranges||[]).forEach(function(r){ var pr=parseRange(r.ports); if(!hit&&pr&&!pr.bad&&pr.ports.indexOf(expandPort(ot.port))>=0) hit={sw:sw,r:r}; }); }); return hit; }
    subs.forEach(function(sj){ var vm=sj.match(/vlan\s*(\d+)/i);
      if(vm){ var v=vm[1], any=false; st.devices.forEach(function(sw){ if(!isSwitch(sw)) return; (sw.cfg.ranges||[]).forEach(function(r){ if(String(r.vlan)===v){ tick(r,'noNet',true,sw.name+' / VLAN '+v+' → No Internet'); any=true; } }); });
        if(!any) hints.push('VLAN '+v+' must not reach the Internet: add its port range, then tick "No Internet for this VLAN" by hand.'); return; }
      var h=devByName(st,sj); if(!h||!isHost(h)||h.type==='attacker') return;
      var fixed=st.addr[h.id+'|NIC']&&st.addr[h.id+'|NIC'].ip, hr=hostRange(h);
      if(fixed||(!hr&&h.type==='server')){ tick(h.cfg,'noNet',true,h.name+' → No Internet'); return; }
      if(hr){ tick(hr.r,'noNet',true,hr.sw.name+' / VLAN '+hr.r.vlan+' ('+h.name+'\'s ports) → No Internet'); return; }
      hints.push(h.name+' must not reach the Internet: tick "No Internet for this VLAN" on its port range by hand.'); });
    var on=/\bonly\s+(?:[A-Za-z][\w-]*\d[\w-]*|[A-Za-z]+-[A-Za-z0-9][\w-]*|(?:PCs?|hosts?|users?)\s+in\s+VLAN\s*\d+)\s+(?:can|may|is\s+allowed\s+to|are\s+allowed\s+to)\s+(?:access|reach|use|browse)\s+(?:the\s+)?internet\b/i.exec(t);
    if(on) hints.push('"Only … can access the Internet": tick "No Internet" on the port ranges of the other PCs.'); })();
  /* "PCs in VLAN 20 may reach PC-S only on weekdays from 08:00 to 18:00" -> Time-limited access on VLAN 20's port ranges */
  t.split(/(?<=\.)\s+/).forEach(function(se){ if(!/\bonly\b/i.test(se)) return; var vm=se.match(/\bVLAN\s*(\d+)/i), tm=se.match(/(\d{1,2}[:.]?\d{2})\s*(?:to|-|until|and|till)\s*(\d{1,2}[:.]?\d{2})/i), dm=se.match(/\b(weekdays?|monday\s+to\s+friday|mon(?:day)?\s*-\s*fri(?:day)?|weekends?|saturday\s+and\s+sunday|daily|every\s+day)\b/i);
    if(!vm||!tm||!dm) return; var days=/week\s*end|saturday/i.test(dm[1])?'weekend':/daily|every/i.test(dm[1])?'daily':'weekdays';
    var am=se.match(/\b(?:reach|access|connect\s+to|use)\s+(?:the\s+)?([A-Za-z][\w-]*|\d+\.\d+\.\d+\.\d+(?:\/\d+)?)/i), dst=''; if(am&&!/^internet$/i.test(am[1])){ var dv=devByName(st,am[1]); dst=dv?dv.name:(ip2n(am[1].split('/')[0])!==null?am[1]:''); if(!dst) return; }
    var fx=function(x){ x=x.replace('.',':'); return /:/.test(x)?x:x.slice(0,-2)+':'+x.slice(-2); }, f=fx(tm[1]), to=fx(tm[2]), any=false;
    st.devices.forEach(function(sw){ if(!isSwitch(sw)) return; (sw.cfg.ranges||[]).forEach(function(r){ if(String(r.vlan)!==vm[1]) return; any=true; r.tw=r.tw||{};
      if(r.tw.on&&r.tw.dst===dst&&r.tw.days===days&&r.tw.from===f&&r.tw.to===to){ acts.push({label:sw.name+' / VLAN '+vm[1]+' → Time-limited access (already set)',undo:null}); return; }
      var old=JSON.parse(JSON.stringify(r.tw)); r.tw={on:true,dst:dst,days:days,from:f,to:to}; acts.push({label:sw.name+' / VLAN '+vm[1]+' → Time-limited access to '+(dst||'the Internet')+', '+days+' '+f+'-'+to,undo:function(){ r.tw=old; }}); }); });
    if(!any) hints.push('Time-limited access for VLAN '+vm[1]+': add its port range first, then press Detect again.'); });
  /* more switch and Topic 3 wordings (Paper G): port-security maximum, root guard, unused ports, SSH only from a VLAN, domain, local user, privilege level, parser view, VLAN names, quiet-mode */
  (function(){ function sentOf(i){ var a=t.lastIndexOf('.',i)+1, b=t.indexOf('.',i); return t.slice(a,b<0?t.length:b+1); }
    function swIn(se){ return st.devices.filter(function(d){ return isSwitch(d)&&new RegExp('(^|[^\\w-])'+d.name.replace(/[-]/g,'\\-')+'(?![\\w-])','i').test(se); }); }
    function vnet(v){ var vi=(st.vlans||{})[v]||{}, c=parseCidr(String(vi.gw||'')+'/'+String(vi.prefix||'')); return c?c.net+'/'+c.p:null; }
    var mm;
    var pm=/(?:at\s+most|maximum\s+(?:of\s+)?|max\.?\s+|up\s+to|no\s+more\s+than)\s*(\d{1,3})\s+MAC\s+address/i.exec(t); if(pm){ var w1b=swBefore(pm.index,120), w1=w1b?[w1b]:swIn(sentOf(pm.index)); if(w1.length===1) tick(w1[0].cfg,'psMax',pm[1],w1[0].name+': port security maximum '+pm[1]); else hints.push('Port security maximum '+pm[1]+': type it in "Port-security max" on the switch.'); }
    var rg=/(?:refuse|reject|block|stop|prevent|ignore)[^.]{0,60}\b(?:better|superior|lower|new|another|rogue|different)\s+root\b|\broot\s+guard\b/i.exec(t); if(rg){ var se1=sentOf(rg.index), w2=st.devices.filter(function(d){ return isSwitch(d)&&new RegExp('(^|[^\\w-])'+d.name.replace(/[-]/g,'\\-')+'(?![\\w-])','i').test(se1.split(/\b(?:from|offered by|sent by)\b/i)[0]); });
      if(!w2.length) w2=st.devices.filter(function(d){ return d.type==='l3sw'; }).slice(0,1); if(w2.length) w2.forEach(function(x){ tick(x.cfg,'rootGuard',true,x.name+' → Root guard on its downlinks'); }); else hints.push('Root guard: tick it on the root switch.'); }
    var un=/[^.]*\bunused\s+(?:switch\s*)?ports?\b[^.]*/i.exec(t); if(un&&/shut/i.test(un[0])){ var w3=swIn(un[0]); if(!w3.length) w3=st.devices.filter(function(d){ return d.type==='l2sw'; }); var uv=un[0].match(/\bVLAN\s*(\d{1,4})/i);
      w3.forEach(function(x){ tick(x.cfg,'unusedShut',true,x.name+' → Shut the unused ports'+(uv?' (VLAN '+uv[1]+')':'')); if(uv) tick(x.cfg,'unusedVlan',uv[1],x.name+': unused ports in VLAN '+uv[1]); }); }
    var so=/\bSSH\b[^.]*?\bonly\s+from\s+(?:the\s+)?(?:PCs?\s+|hosts?\s+|users?\s+)?(?:in|on|of)?\s*VLAN\s*(\d{1,4})|\bonly\s+from\s+(?:the\s+)?(?:PCs?\s+|hosts?\s+)?(?:in|on)\s+VLAN\s*(\d{1,4})[^.]*\bSSH\b/i.exec(t);
    if(so){ var v1=so[1]||so[2], dS=nearest(so.index,isCfg,200,120), net=vnet(v1); if(dS){ tick(dS.cfg,'t3.ssh.on',true,dS.name+' → SSH'); tick(dS.cfg,'t3.ssh.acl',true,dS.name+' → SSH only from VLAN '+v1); if(net) tick(dS.cfg,'t3.ssh.aclNet',net,dS.name+': SSH allowed from '+net); else hints.push('SSH only from VLAN '+v1+': type that VLAN\'s network in "Allowed network" (set the VLAN\'s gateway first).'); } }
    st.secretsSeen=st.secretsSeen||{}; var dm=/\bdomain(?:\s+name)?\s+(?:of\s+|is\s+)?["']?([a-z0-9-]+(?:\.[a-z0-9-]+)+)["']?/i.exec(t); if(dm){ st.secretsSeen.domain=true; if(st.secrets.domain!==dm[1]) tick(st.secrets,'domain',dm[1],'Domain name '+dm[1]); }
    var lu=/\blocal\s+user(?:name)?\s+["']?([A-Za-z][\w-]*)["']?\s*\(?\s*(?:with\s+(?:the\s+)?)?(?:secret|password)\s+["']?([^\s,;)"']+)/i.exec(t);
    if(lu){ st.secretsSeen.user=true; st.secretsSeen.pass=true; if(st.secrets.user!==lu[1]) tick(st.secrets,'user',lu[1],'Local username '+lu[1]); if(st.secrets.pass!==lu[2]) tick(st.secrets,'pass',lu[2],'Local password '+lu[2]); }
    var pv=/\buser\s+["']?([A-Za-z][\w-]*)["']?\s*\(?\s*(?:secret|password)\s+["']?([^\s,;)"']+)["']?\s*\)?\s*(?:logs?\s+in\s+)?at\s+privilege\s+level\s+(\d{1,2})(?:[^.]*?\b(?:can\s+)?run\s+([^.]+?))?\./i.exec(t);
    if(pv){ var dP=nearest(pv.index,isCfg,260,160)||only(st.devices.filter(function(d){return d.type==='router';})); if(dP){ tick(dP.cfg,'t3.priv.on',true,dP.name+' → privilege level '+pv[3]+' user '+pv[1]); tick(dP.cfg,'t3.priv.user',pv[1],dP.name+': privilege user '+pv[1]); tick(dP.cfg,'t3.priv.pass',pv[2],dP.name+': privilege user secret'); tick(dP.cfg,'t3.priv.level',pv[3],dP.name+': privilege level '+pv[3]);
      if(pv[4]){ var cm=pv[4].replace(/\s+and\s+/gi,'\n').replace(/\s*,\s*/g,'\n').trim(); tick(dP.cfg,'t3.priv.cmds',cm,dP.name+': level '+pv[3]+' may run '+cm.replace(/\n/g,', ')); } } }
    var vw=/\b(?:parser\s+|CLI\s+)?view\s+["']?([A-Za-z][\w-]*)["']?\s+(?:lets|allows|for)\s+(?:the\s+)?user\s+["']?([A-Za-z][\w-]*)["']?\s*\(?\s*(?:secret|password)\s+["']?([^\s,;)"']+)["']?\s*\)?\s*(?:to\s+)?run\s+(?:only\s+)?([^.]+?)\./i.exec(t);
    if(vw){ var dV=nearest(vw.index,isCfg,260,160)||only(st.devices.filter(function(d){return d.type==='router';})); if(dV){ var vc=vw[4].replace(/\s+and\s+/gi,'\n').replace(/\s*,\s*/g,'\n').trim(); tick(dV.cfg,'t3.view.on',true,dV.name+' → parser view '+vw[1]); tick(dV.cfg,'t3.view.name',vw[1],dV.name+': view '+vw[1]); tick(dV.cfg,'t3.view.user',vw[2],dV.name+': view user '+vw[2]); tick(dV.cfg,'t3.view.userPass',vw[3],dV.name+': view user secret'); tick(dV.cfg,'t3.view.cmds',vc,dV.name+': view commands '+vc.replace(/\n/g,', ')); } }
    var vn=[]; var rvn=/\bname\s+VLAN\s*(\d{1,4})\s+["']?([A-Za-z][\w-]*)["']?|\bVLAN\s*(\d{1,4})\s+(?:is\s+)?(?:named|called)\s+["']?([A-Za-z][\w-]*)["']?/gi; while((mm=rvn.exec(t))) vn.push((mm[1]||mm[3])+' '+(mm[2]||mm[4]));
    var rvn2=/\band\s+VLAN\s*(\d{1,4})\s+["']?([A-Z][\w-]*)["']?/g; if(vn.length){ var vt=t.slice(rvn.lastIndex||0); } (t.match(/\bname\s+VLAN\s*\d{1,4}\s+["']?[A-Za-z][\w-]*["']?\s+and\s+VLAN\s*\d{1,4}\s+["']?[A-Za-z][\w-]*/gi)||[]).forEach(function(x){ var y=x.match(/and\s+VLAN\s*(\d{1,4})\s+["']?([A-Za-z][\w-]*)/i); if(y) vn.push(y[1]+' '+y[2]); });
    if(vn.length){ var cur={}; String(st.secrets.vlanNames||'').replace(/(\d{1,4})\s*[=:]?\s*([A-Za-z][\w-]*)/g,function(_,n,nm){ cur[n]=nm; return _; }); vn.forEach(function(x){ var p=x.split(' '); cur[p[0]]=p[1]; }); var vs=Object.keys(cur).map(function(k){ return k+' '+cur[k]; }).join(', '); if(vs!==st.secrets.vlanNames) tick(st.secrets,'vlanNames',vs,'VLAN names: '+vs); }
    var qm=/\b(?:block|blocks|blocked)\b[^.]*\b(?:but|except)\b[^.]*?\b(?:PCs?|hosts?|users?)\s+(?:in|on)\s+VLAN\s*(\d{1,4})[^.]*\b(?:still|able|allowed)\b/i.exec(t);
    if(qm){ var dQ=nearest(qm.index,isCfg,220,120)||only(st.devices.filter(function(d){return d.type==='router';})), qn=vnet(qm[1]); if(dQ){ tick(dQ.cfg,'t3.login.block',true,dQ.name+' → login block'); if(qn) tick(dQ.cfg,'t3.login.quietNet',qn,dQ.name+': VLAN '+qm[1]+' may still log in during the block (quiet-mode)'); else hints.push('Login quiet-mode: type VLAN '+qm[1]+'\'s network in "Still allowed to log in during the block".'); } }
    var lb=/after\s+(\d+)\s+failed\s+login\s+attempts?\s+within\s+(\d+)\s+seconds?[^.]*?\bblocks?\b[^.]*?\bfor\s+(\d+)\s+seconds?/i.exec(t);
    if(lb){ var dL=nearest(lb.index,isCfg,220,120)||only(st.devices.filter(function(d){return d.type==='router';})); if(dL){ tick(dL.cfg,'t3.login.block',true,dL.name+' → login block'); tick(dL.cfg,'t3.login.attempts',lb[1],dL.name+': '+lb[1]+' attempts'); tick(dL.cfg,'t3.login.within',lb[2],dL.name+': within '+lb[2]+' s'); tick(dL.cfg,'t3.login.blockFor',lb[3],dL.name+': block for '+lb[3]+' s'); } } })();
  /* HSRP priority, NetFlow export interval, syslog, NetFlow, NTP (Topic 3 wordings) */
  (function(){ var mm;
    var hp=/\bHSRP\b[^.]*?\bpriority\s+(?:of\s+|value\s+)?(\d{3})\b|\bpriority\s+(?:of\s+|value\s+)?(\d{3})\b[^.]*?\bHSRP\b|\bactive\s+(?:gateway|router|switch)\b[^.]*?\bpriority\s+(?:of\s+)?(\d{3})\b/i.exec(t);
    if(hp){ var pv=hp[1]||hp[2]||hp[3]; if(+pv>100&&+pv<=255) tick(st.opts,'hsrpPri',pv,'HSRP priority '+pv+' on the active switch'); }
    var ct=/(?:cache\s+timeout|cache\b[^.]{0,30}\bexport\w*\s+every|export\w*\s+(?:the\s+)?(?:netflow\s+)?cache\s+every|active\s+timeout|every\s+\d+\s+seconds?[^.]{0,40}\b(?:netflow|cache|flows?)\b|\b(?:netflow|flows?)\b[^.]{0,60}every\s+\d+\s+seconds?)[^.]*/i.exec(t);
    var nfDevs=st.devices.filter(function(d){ return isCfg(d)&&d.type!=='fw'; });
    if(ct){ var cs=ct[0].match(/(\d+)\s*(?:s\b|sec|seconds)/i)||t.slice(Math.max(0,ct.index-60),ct.index+ct[0].length).match(/(\d+)\s*(?:s\b|sec|seconds)/i), dC=nearest(ct.index,isCfg,200,120)||only(st.devices.filter(function(d){return d.cfg&&d.cfg.t3&&d.cfg.t3.netflow&&d.cfg.t3.netflow.on;}))||only(st.devices.filter(function(d){return d.type==='router';}));
      if(cs&&dC){ tick(dC.cfg,'t3.netflow.on',true,dC.name+' → NetFlow'); tick(dC.cfg,'t3.netflow.cacheT',cs[1],dC.name+': NetFlow export every '+cs[1]+' s (cache timeout active)'); } else hints.push('NetFlow export interval: type the seconds in "Export every N seconds" on the NetFlow device.'); }
    var LV={'0':'emergencies','1':'alerts','2':'critical','3':'errors','4':'warnings','5':'notifications','6':'informational','7':'debugging'};
    var sl=/\b(?:sends?|forwards?|logs?|reports?)\b[^.]*?\b(?:syslog|log)\s*(?:messages?)?[^.]*?\b(?:severity|level)\s+(?:of\s+|level\s+)?(emergencies|alerts|critical|errors|warnings|notifications|informational|debugging|[0-7])\b[^.]*?\bto\s+(?:the\s+)?(?:syslog\s+server\s+)?([A-Za-z][\w-]*|\d+\.\d+\.\d+\.\d+)/i.exec(t)||/\bsyslog\s+messages?\s+(?:of\s+)?(?:severity\s+)?(emergencies|alerts|critical|errors|warnings|notifications|informational|debugging|[0-7])\b[^.]*?\bto\s+(?:the\s+)?([A-Za-z][\w-]*|\d+\.\d+\.\d+\.\d+)/i.exec(t);
    if(sl){ var dSl=nearest(sl.index,isCfg,40,200)||nearest(sl.index,isCfg,200,120), lvl=LV[sl[1]]||sl[1].toLowerCase(), se=t.slice(sl.index,t.indexOf('.',sl.index)<0?t.length:t.indexOf('.',sl.index));
      if(dSl){ tick(dSl.cfg,'t3.syslog.on',true,dSl.name+' → syslog'); tick(dSl.cfg,'t3.syslog.level',lvl,dSl.name+': syslog level '+lvl+' and above'); if(/timestamp/i.test(se)) tick(dSl.cfg,'t3.syslog.ts',true,dSl.name+': timestamps on log messages');
        var sv=devByName(st,sl[2]); if(sv&&isHost(sv)) tick(sv.cfg,'roles.syslog',true,sv.name+' = syslog server'); else if(ip2n(sl[2])!==null) tick(dSl.cfg,'t3.syslog.server',sl[2],dSl.name+': syslog server '+sl[2]); } }
    var nf=/\b(?:records?|monitors?|captures?|collects?|meters?)\b[^.]*?\btraffic\s+(entering|coming\s+in(?:to)?|arriving\s+(?:on|at)|received\s+on|inbound\s+on|on|leaving|exiting|sent\s+out\s+of|in\s+both\s+directions\s+on)\s+(?:interface\s+)?((?:GigabitEthernet|Gi|G)\s?\d+\/\d+\/\d+)[^.]*?\bNetFlow\b[^.]*?\b(?:to|at)\s+(?:the\s+)?(?:collector\s+)?([A-Za-z][\w-]*|\d+\.\d+\.\d+\.\d+)(?:[^.]*?\bUDP\s+(?:port\s+)?(\d+))?/i.exec(t);
    if(nf){ var dN=nearest(nf.index,isCfg,40,200)||nearest(nf.index,isCfg,200,120);
      if(dN){ tick(dN.cfg,'t3.netflow.on',true,dN.name+' → NetFlow'); tick(dN.cfg,'t3.netflow.port',expandPort(nf[2]),dN.name+': NetFlow on '+shortPort(expandPort(nf[2]))); if(/both/i.test(nf[1])) tick(dN.cfg,'t3.netflow.both',true,dN.name+': NetFlow both directions'); if(nf[4]) tick(dN.cfg,'t3.netflow.udp',nf[4],dN.name+': NetFlow UDP '+nf[4]);
        var cv=devByName(st,nf[3]); if(cv&&isHost(cv)) tick(cv.cfg,'roles.netflow',true,cv.name+' = NetFlow collector'); else if(ip2n(nf[3])!==null) tick(dN.cfg,'t3.netflow.collector',nf[3],dN.name+': NetFlow collector '+nf[3]);
        if(/leaving|exiting|sent\s+out/i.test(nf[1])) hints.push('NetFlow on outgoing traffic: the tool monitors input; tick "Both directions" or type "ip flow monitor NF-MONITOR output" under the interface.'); } }
    var nm=/\b([A-Za-z][\w-]*\d[\w-]*)\s+is\s+(?:to\s+be\s+|acts?\s+as\s+)?(?:the\s+)?NTP\s+(?:master|server)\b(?:[^.]{0,20}?stratum\s+(\d{1,2}))?/i.exec(t);
    if(nm){ var dM=devByName(st,nm[1]); if(dM&&isCfg(dM)&&dM.type!=='fw'){ tick(dM.cfg,'t3.ntp.mode','master',dM.name+' = NTP master'); if(nm[2]) tick(dM.cfg,'t3.ntp.stratum',nm[2],dM.name+': NTP stratum '+nm[2]); } }
    var rc=/\b([A-Za-z][\w-]*\d[\w-]*)\s+(?:is\s+|must\s+be\s+|should\s+be\s+)?(?:synchroni[sz](?:es|ing|e)|syncs?|gets?)\s+its\s+(?:clock|time)\s+(?:with|from|to)\s+(?:a\s+suitable\s+|an?\s+)?(Internet\s+time\s+source|Internet\s+NTP\s+server|public\s+NTP\s+server|[A-Za-z][\w-]*\d[\w-]*|\d+\.\d+\.\d+\.\d+)/gi;
    while((mm=rc.exec(t))){ var dc=devByName(st,mm[1]); if(!dc||!isCfg(dc)) continue; tick(dc.cfg,'t3.ntp.mode','client',dc.name+' = NTP client'+(/internet|public/i.test(mm[2])?' of an Internet time source':' of '+mm[2]));
      if(/internet|public/i.test(mm[2])&&dc.type==='router') tick(dc.cfg,'t3.ntp.server','216.239.35.0',dc.name+': NTP server 216.239.35.0 (Google)'); else if(ip2n(mm[2])!==null) tick(dc.cfg,'t3.ntp.server',mm[2],dc.name+': NTP server '+mm[2]);
      var up=devByName(st,mm[2]); if(up&&isCfg(up)&&up.type!=='fw'&&up.cfg.t3.ntp.mode==='off') tick(up.cfg,'t3.ntp.mode','master',up.name+' = NTP master (serves '+dc.name+')'); } })();
  /* things the tool cannot write: remind, with the line to type in "Extra lines" */
  [[/\bntp\s+peer|\bpeer\s+with\b[^.]*\bntp|\bntp\b[^.]*\bpeers?\b/i,'NTP peer: not a tool setting. Extra lines: "ntp peer <address>".','ntp peer'],
   [/\bprefer(?:red)?\b[^.]*\bntp|\bntp\b[^.]*\bprefer/i,'NTP preferred server: not a tool setting. Extra lines: "ntp server <address> prefer".',' prefer'],
   [/\bntp\s+broadcast|\bbroadcast\b[^.]*\bntp/i,'NTP broadcast: not a tool setting. Extra lines under the interface: "ntp broadcast" (client: "ntp broadcast client").','ntp broadcast'],
   [/logging\s+buffered|log\s+buffer|buffer(?:ed)?\s+logging/i,'Buffered logging: not a tool setting. Extra lines: "logging buffered <size> <level>".','logging buffered'],
   [/logging\s+synchronous|synchronous\s+logging/i,'logging synchronous: not a tool setting. Extra lines: "line con 0" / " logging synchronous" / " exit".','logging synchronous'],
   [/(?:no|disable)\s+(?:console\s+logging|logging\s+console)/i,'No console logging: Extra lines: "no logging console".','logging console'],
   [/exec[- ]timeout|idle\s+(?:session\s+)?timeout|log(?:ged)?\s+out\s+after/i,'Session timeout: Extra lines: "line vty 0 15" (or "line con 0") / " exec-timeout <min> <sec>" / " exit".','exec-timeout'],
   [/\blogin\s+delay|delay\s+(?:of\s+)?\d+\s+seconds?\s+between\s+login/i,'Login delay: Extra lines: "login delay <seconds>".','login delay'],
   [/object[- ]group/i,'Object group: Extra lines: "object-group network <NAME>" / " host <ip>" / " exit", then use "object-group <NAME>" in the ACL line (Custom ACLs).','object-group'],
   [/\bresequence\b/i,'ACL resequence: Extra lines: "ip access-list resequence <NAME> 10 10".','resequence'],
   [/\b(?:layer\s*3|L3|routed)\s+(?:etherchannel|port[- ]channel)/i,'Layer 3 EtherChannel: not a tool setting. Extra lines: "interface range <ports>" / " no switchport" / " channel-group 1 mode active" / " exit" / "interface Port-channel1" / " no switchport" / " ip address <ip> <mask>" / " exit".','channel-group'],
   [/\bsuperview\b/i,'Superview: tick it under Role-based CLI view (Superview).',null],
   [/\b(?:two|second|another)\s+(?:parser\s+)?views?\b/i,'A second parser view: the tool writes one. Type the second "parser view <NAME>" block in Extra lines (after "enable view").','parser view']
  ].forEach(function(x){ if(x[0].test(t)) hints.push('Not in the tool (type by hand): '+x[1]); });
  /* the recovery sentence covers every switch this question puts a defence on */
  var rvAll=t.match(/recover\w*(?:\s+(?:automatically|by\s+itself|itself|on\s+its\s+own|again))?\s+(?:after|in|within)\s+\d+\s*(?:s\b|sec|seconds)/gi)||[];
  if(rv&&rvAll.length===1&&!/manual/i.test(t)) Object.keys(defSw).forEach(function(k){ var dz=defSw[k]; if(String(dz.cfg.errSec||'')!==String(rv[1])) tick(dz.cfg,'errSec',String(rv[1]),dz.name+': auto-recover after '+rv[1]+' s'); });
  var ips=[], ri=/\b(\d{1,3}(?:\.\d{1,3}){3})\s*\/\s*(\d{1,2})\b/g; while((m=ri.exec(t))){ var c=mk(m[1],+m[2]); if(c) ips.push(c); }
  return {acts:acts,hints:hints,ips:ips}; }

/* ================= PASTE THE PAPER'S TABLE ================= */
function applyTable(st,text){ var rep=[], prev=null, C=analyse(st), dhcpV={};
  /* Packet Tracer canvas, paper printed with rack port names: map them */
  function ptMap(d,p){ if(st.platform!=='pt'||!p||!d) return p; var list=portsFor(st,d.type)||[]; if(list.indexOf(p)>=0) return p; var m;
    if(isSwitch(d)&&(m=p.match(/^GigabitEthernet1\/0\/(\d+)$/))) return 'FastEthernet0/'+m[1];
    if(d.type==='fw'&&(m=p.match(/^Ethernet1\/(\d+)$/))) return 'GigabitEthernet1/'+m[1];
    if(d.type==='router'){ if(p==='GigabitEthernet0/0/0') return 'GigabitEthernet0/0'; if(p==='GigabitEthernet0/0/1'||p==='GigabitEthernet0/1/1') return 'GigabitEthernet0/1'; if(p==='GigabitEthernet0/0/2') return 'GigabitEthernet0/2'; }
    return p; }
  String(text||'').split(/\r?\n/).forEach(function(line){ var raw=line.trim(); if(!raw) return; if(/interface/i.test(raw)&&/(device|address|mask)/i.test(raw)&&!/\d+\.\d+\.\d+\.\d+/.test(raw)) return; if(/^[-|=+\s,;]+$/.test(raw)) return;
    var s=raw.replace(/[–—]/g,'-').replace(/[()]/g,' ').replace(/\b(first|last)\s+usable(?:\s+ip)?(?:\s+address(?:es)?)?\s+(?:of|in|from)\s+(?:the\s+)?(?:allocated\s+)?public\s+(?:ip\s+)?(?:address\s+)?block/ig,function(_,w){return ' '+w.toUpperCase()+'USABLE PUBBLOCK ';}).replace(/\b(first|last)\s+usable(?:\s+(?:ip\s+)?address(?:es)?)?/ig,function(_,w){return ' '+w.toUpperCase()+'USABLE ';}).replace(/\buse\s+(?:an?\s+)?appropriate\s+ip(?:\s+address(?:es)?)?/ig,' SUITABLE ').replace(/\bappropriate(?:\s+ip(?:\s+address(?:es)?)?)?/ig,' SUITABLE ').replace(/refer(?:\s+to)?\s+appendix\s+a/ig,' APPX ').replace(/appendix\s+a/ig,' APPX ').replace(/suitable\s+(?:subnet\s+)?mask/ig,' SUITMASK ').replace(/suitable\s+ip(?:\s+address)?(?:\s*\/\s*mask)?/ig,' SUITABLE ').replace(/\bsuitable\b/ig,' SUITABLE ').replace(/[|,;\t]+/g,' ').replace(/(\d)\s+\/\s*(\d)/g,'$1 /$2').replace(/([A-Za-z]+\d+(?:\/\d+)+)\s+-\s+((?:[A-Za-z]+\d+(?:\/\d+)+)|\d+)(?=\s|$)/g,'$1-$2');
    var tok=s.split(/\s+/).filter(Boolean); if(!tok.length) return; var dev=null, i=0, d=devByName(st,tok[0])||devByName(st,tok[0].replace(/\/$/,''));
    if(d){ dev=d; i=1; prev=d; } else if(tok.length>1&&devByName(st,tok[0]+' '+tok[1])){ dev=devByName(st,tok[0]+' '+tok[1]); i=2; prev=dev; }
    else { var nrm=function(t){ return String(t||'').toLowerCase().replace(/[^a-z0-9]/g,''); }, cont=(tok[0]==='-'||/^(nic|vlan|dhcp|SUITABLE|SUITMASK|APPX|FIRSTUSABLE|LASTUSABLE|PUBBLOCK)$/i.test(tok[0])||/^\d/.test(tok[0])||/^\//.test(tok[0])||(/\d/.test(tok[0])&&!!parseRange(tok[0].replace(/\.\d+$/,''))&&!parseRange(tok[0].replace(/\.\d+$/,'')).bad));
      if(cont) dev=prev;
      else { var by=function(n){ var hit=st.devices.filter(function(x){ return nrm(x.name)===n; }); return hit.length===1?hit[0]:null; }, a1=by(nrm(tok[0])), a2=tok.length>1?by(nrm(tok[0])+nrm(tok[1])):null, wb=/^(web|webserver|www)$/i.test(nrm(tok[0])+(/^server$/i.test(tok[1]||'')?'server':''))?st.devices.filter(function(x){ return isHost(x)&&x.cfg.roles&&x.cfg.roles.web; }):[];
        if(a2){ dev=a2; i=2; prev=dev; } else if(a1){ dev=a1; i=1; prev=dev; } else if(wb.length===1){ dev=wb[0]; i=/^server$/i.test(tok[1]||'')?2:1; prev=dev; }
        else { rep.push({line:raw,ok:false,msg:'no device named "'+tok[0]+'" on the canvas. Use the name shown on the canvas as the first word, or rename the device'}); return; } } }
    if(!dev){ rep.push({line:raw,ok:false,msg:'no device with that name on the canvas'}); return; }
    var nDh=0, port=null, rng=null, pfx=null, quads=[], mode=null, seenVal=false, pick=null, pubB=false, rowVlan=null, subV=null, suitM=false, loop=false, remap='';
    for(;i<tok.length;i++){ var x=tok[i], m;
      if(/^[A-Za-z]/.test(x)&&/\d/.test(x)) x=x.replace(/(^[A-Za-z]+|\/)0+(?=\d)/g,'$1'); /* G01/0/1 is G1/0/1 */
      if(/^(lo|loopback)$/i.test(x)&&/^\d+$/.test(tok[i+1]||'')&&(dev.type==='router'||dev.type==='l3sw')){ port='Loopback'+tok[i+1]; loop=true; i++; continue; }
      if((m=x.match(/^(?:lo|loopback)(\d+)$/i))&&(dev.type==='router'||dev.type==='l3sw')){ port='Loopback'+m[1]; loop=true; continue; }
      if(/^vlan$/i.test(x)){ if(/^\d{1,4}$/.test(tok[i+1]||'')){ rowVlan=tok[i+1]; i++; } continue; } /* "VLAN 10" names the VLAN; the 10 is never a prefix */
      if((m=x.match(/^([A-Za-z]+\d+(?:\/\d+)*)\.(\d{1,4})$/))&&dev.type==='router'){ var pb0=parseRange(m[1]); if(pb0&&!pb0.bad&&pb0.ports.length===1){ port=pb0.ports[0]; subV=m[2]; continue; } }
      if(x==='-'){ if(seenVal) quads.push(null); continue; }
      if(/^(FIRSTUSABLE|LASTUSABLE|first|last)$/.test(x)||/^(first|last)$/i.test(x)){ pick=/^f/i.test(x)?'first':'last'; seenVal=true; continue; }
      if(x==='SUITMASK'||/^mask$/i.test(x)){ suitM=true; continue; }
      if(x==='PUBBLOCK'){ pubB=true; seenVal=true; continue; }
      if(x==='APPX'){ mode='appx'; seenVal=true; continue; } if(x==='SUITABLE'){ if(quads.length) continue; /* a Suitable after the address is the mask or gateway column */ mode='suit'; seenVal=true; continue; } if(/^(?:dhcp|dynamic|dhcp-assigned|dhcp-client|automatic|obtained)$/i.test(x)){ if(mode==='dhcp'){ nDh++; if(!(nDh===2&&pfx===null)&&!quads.length) quads.push(null); continue; } mode='dhcp'; nDh=1; seenVal=true; continue; }
      if((m=x.match(/^\/(\d{1,2})$/))){ pfx=+m[1]; continue; }
      if(/^\d{1,2}$/.test(x)&&+x>=8&&+x<=32&&pfx===null&&seenVal){ pfx=+x; continue; }
      if((m=x.match(/^(\d+\.\d+\.\d+\.\d+)(?:\/(\d{1,2}))?$/))){ if(m[2]==null&&pfx===null&&/^255\./.test(x)&&parsePrefix(x)!==null&&seenVal){ pfx=parsePrefix(x); continue; } if(ip2n(m[1])===null) continue; quads.push(m[1]); if(m[2]!=null&&pfx===null) pfx=+m[2]; seenVal=true; continue; }
      if(/^nic$/i.test(x)) continue;
      if(/^[A-Za-z]/.test(x)&&/\d/.test(x)){ var pr=parseRange(x); if(pr&&!pr.bad){ if(pr.ports.length>1) rng=pr; else port=pr.ports[0]; continue; } } }
    if(port&&!loop) port=ptMap(dev,port); if(port&&subV) port=port+'.'+subV; if(rng){ rng={ports:rng.ports.map(function(p){return ptMap(dev,p);})}; }
    var pubNote=''; if(pubB) pubNote=' — from Appendix A ('+C.A.label+'); apply the table again if you change the rack or the ISP';
    if(pick&&pubB){ var pb=C.A&&C.A.pub; if(!pb){ rep.push({line:raw,ok:false,msg:'the public block is not known yet: set the rack (Appendix A) first'}); return; } quads.unshift(pick==='first'?pb.first:pb.last); if(pfx===null) pfx=pb.p; pick=null; }
    if(pick){ var un=(quads[0]&&pfx!==null&&pfx<=30)?mk(quads[0],pfx):null; if(!un){ rep.push({line:raw,ok:false,msg:'"'+pick+' usable" needs the network and prefix on the same line, for example 192.168.30.80/29 '+pick+' usable'}); return; } quads[0]=(pick==='first'?un.first:un.last); }
    var ip=null, gw=null, dns=null; if(mode){ gw=quads[0]||null; dns=quads[1]||null; } else { ip=quads[0]||null; gw=quads[1]||null; dns=quads[2]||null; }
    if(gw&&!dns&&/^(8\.8\.8\.8|8\.8\.4\.4|1\.1\.1\.1|1\.0\.0\.1|9\.9\.9\.9)$/.test(gw)){ dns=gw; gw=null; } /* a public DNS server in the gateway column is the DNS */
    var swRow=isSwitch(dev)&&(rng||(port&&((C.ranges[dev.id]||[]).some(function(r){return r.set[port];})||rowVlan)));
    if(isHost(dev)||swRow){
      if(rng||port){ var ports=rng?rng.ports:[port], hit=null, hsw=null; (function(){ var first=isSwitch(dev)?[dev]:[]; if(isHost(dev)) st.cables.forEach(function(c){ var o=c.a.dev===dev.id?c.b.dev:(c.b.dev===dev.id?c.a.dev:null); var od=o&&st.devices.filter(function(x){return x.id===o;})[0]; if(od&&isSwitch(od)&&first.indexOf(od)<0) first.push(od); }); return first.concat(st.devices.filter(function(x){return first.indexOf(x)<0;})); })().forEach(function(swd){ (C.ranges[swd.id]||[]).forEach(function(r){ if(!hit&&ports.some(function(p){return r.set[p];})){ hit=r; hsw=swd; } }); });
        if(!hit){ rep.push({line:raw,ok:false,msg:'no switch has a port range for '+shortPort(ports[0])+(ports.length>1?'-'+portNum(ports[ports.length-1]):'')+' yet. Right-click the switch, add the range, then press Apply again'}); return; }
        if(isSwitch(dev)&&!mode&&ip){ dns=gw; gw=ip; ip=null; } /* a switch port range has no address of its own: the address on its row is the VLAN gateway */
        var v=st.vlans[hit.vlan]=st.vlans[hit.vlan]||{}; if(gw) v.gw=gw; if(pfx!==null) v.prefix=String(pfx); if(dns) v.dns=dns;
        if(mode==='dhcp'){ v.mode='dhcp'; delete v.byPc; dhcpV[hit.vlan]=1; if(isHost(dev)){ dev.cfg.mode='dhcp'; delete st.addr[dev.id+'|NIC']; } }
        else if(isHost(dev)&&ip){ if(dev.cfg.mode==='dhcp') dev.cfg.mode='auto'; if(!serverish(dev)&&!dhcpV[hit.vlan]){ v.mode='static'; v.byPc=dev.id; } else if(!v.mode) v.mode='dhcp'; } /* a plain PC with a fixed address makes its VLAN static; a server with a fixed address does not */
        else if(!v.mode) v.mode='dhcp';
        delete v.assumed; if(isHost(dev)&&ip&&mode!=='dhcp') st.addr[dev.id+'|NIC']={ip:ip,p:pfx!==null?String(pfx):''};
        rep.push({line:raw,ok:true,msg:'VLAN '+hit.vlan+' on '+hsw.name+': '+(v.mode==='dhcp'?'DHCP':'static')+(v.gw?', gateway '+v.gw:'')+(v.prefix?' /'+v.prefix:'')+(v.dns?', DNS '+v.dns:'')}); return; }
      var key=dev.id+'|NIC', hm=C.mem[key], hvn=(hm&&hm.seg.kind==='vlan')?hm.seg.vlan:(rowVlan||null), hv=hvn?(st.vlans[hvn]=st.vlans[hvn]||{}):null; if(hv){ if(gw) hv.gw=gw; if(pfx!==null) hv.prefix=String(pfx); if(dns) hv.dns=dns; if(gw||pfx!==null) delete hv.assumed; }
      if(mode==='suit'||mode==='appx'){ delete st.addr[key]; rep.push({line:raw,ok:true,msg:dev.name+': filled in automatically (suitable IP)'}); return; }
      if(mode==='dhcp'){ dev.cfg.mode='dhcp'; delete st.addr[key]; if(hv){ hv.mode='dhcp'; delete hv.byPc; dhcpV[hvn]=1; } rep.push({line:raw,ok:true,msg:dev.name+': DHCP client'+(hvn?' (VLAN '+hvn+' on DHCP)':'')}); return; }
      if(ip){ st.addr[key]={ip:ip,p:pfx!==null?String(pfx):''}; if(gw&&!hv) st.addr[key].gw=gw; /* the gateway this host's row names: a "Suitable IP" router or firewall port in its subnet takes it */ if(dev.cfg.mode==='dhcp') dev.cfg.mode='auto'; var sv='';
        if(hv&&!serverish(dev)&&!dhcpV[hvn]){ hv.mode='static'; hv.byPc=dev.id; sv='. VLAN '+hvn+' set to static: no DHCP pool or relay for it. If other PCs in VLAN '+hvn+' use DHCP, set it back to DHCP in the grid'; }
        rep.push({line:raw,ok:true,msg:dev.name+' = '+ip+(pfx!==null?'/'+pfx:'')+sv+pubNote}); return; }
      rep.push({line:raw,ok:false,msg:'no IP address found in this line'}); return; }
    if(dev.type==='isp'){ rep.push({line:raw,ok:false,msg:'the ISP side comes from Appendix A'}); return; }
    if(!port&&!rng&&rowVlan&&ip&&mode!=='dhcp'&&(dev.type==='l3sw'||dev.type==='l2sw')){ /* "DSW1 | VLAN 10 | 192.168.10.254 | /24": the VLAN interface (SVI) of that switch */
      var vv=st.vlans[rowVlan]=st.vlans[rowVlan]||{}, vk2=dev.id+'|Vlan'+rowVlan;
      if(dev.type==='l2sw'){ dev.cfg.mgmtVlan=rowVlan; dev.cfg.mgmtIp=ip+(pfx!==null?'/'+pfx:''); if(gw&&!vv.gw) vv.gw=gw; if(pfx!==null&&!vv.prefix) vv.prefix=String(pfx); rep.push({line:raw,ok:true,msg:dev.name+': management address '+ip+(pfx!==null?'/'+pfx:'')+' on VLAN '+rowVlan+(gw?', gateway '+gw:'')}); return; }
      st.addr[vk2]={ip:ip,p:pfx!==null?String(pfx):''}; if(!String(vv.gw||'').trim()) vv.gw=ip; if(pfx!==null) vv.prefix=String(pfx); delete vv.assumed; if(!vv.mode) vv.mode='dhcp';
      rep.push({line:raw,ok:true,msg:dev.name+' VLAN '+rowVlan+' interface = '+ip+(pfx!==null?'/'+pfx:'')+(vv.gw===ip?' (the gateway of VLAN '+rowVlan+')':' (gateway of VLAN '+rowVlan+' stays '+vv.gw+': a shared/HSRP address)')}); return; }
    if(!port){ var mine=Object.keys(C.mem).filter(function(k){return C.mem[k].d===dev;}); if(mine.length===1) port=C.mem[mine[0]].port; else { rep.push({line:raw,ok:false,msg:'no interface name found in this line'}); return; } }
    if(loop){ if(!ip){ rep.push({line:raw,ok:false,msg:'no IP address found in this line'}); return; } st.addr[dev.id+'|'+port]={ip:ip,p:pfx!==null?String(pfx):'32'}; rep.push({line:raw,ok:true,msg:dev.name+' '+port+' = '+ip+'/'+(pfx!==null?pfx:32)+': written as a loopback interface. Other devices get no route to it by themselves'}); return; }
    var k2=dev.id+'|'+port, endOf=function(pp){ return (C.ends[dev.id]||[]).filter(function(e){return e.port===pp;})[0]||null; }, cend=endOf(port), cabled=!!C.mem[k2]||!!cend; /* a trunk port between two switches is cabled too, even before its address makes it a routed link */
    if(!cabled&&st.platform!=='pt'&&dev.type==='router'&&port==='GigabitEthernet0/1/1'){ var alt=dev.id+'|GigabitEthernet0/0/1'; if(C.mem[alt]&&!String((st.addr[alt]||{}).ip||'').trim()){ port='GigabitEthernet0/0/1'; k2=alt; cabled=true; remap=' (the paper prints G0/1/1; on the rack that is the lab management port, so this row is applied to G0/0/1, where your cable is)'; } }
    if(ip&&pfx===null&&suitM&&cabled){ var sg=C.mem[k2]?C.mem[k2].seg:null, ce=endOf(port), two=sg?(sg.kind!=='vlan'&&sg.kind!=='wan'&&sg.members.length===2&&!sg.hosts.length):(ce&&!isHost(ce.o.d)&&ce.o.d.type!=='isp'); if(two){ pfx=30; remap+=' (suitable mask: /30, a link between two devices)'; } }
    if(mode==='appx'||mode==='suit'){ delete st.addr[k2]; rep.push({line:raw,ok:cabled,msg:dev.name+' '+shortPort(port)+': filled in automatically ('+(mode==='appx'?'Appendix A':'suitable IP')+')'+remap+(cabled?'':' — NOT USED: '+shortPort(port)+' has no cable on the canvas. Check the port name against your drawing')}); return; }
    if(ip&&subV){ st.addr[k2]={ip:ip,p:pfx!==null?String(pfx):''}; var sv2=st.vlans[subV]=st.vlans[subV]||{}; sv2.gw=ip; if(pfx!==null) sv2.prefix=String(pfx); delete sv2.assumed; rep.push({line:raw,ok:true,msg:dev.name+' '+shortPort(port)+' = '+ip+(pfx!==null?'/'+pfx:'')+': subinterface for VLAN '+subV+' (router-on-a-stick), and the gateway of VLAN '+subV}); return; }
    if(ip){ st.addr[k2]={ip:ip,p:pfx!==null?String(pfx):''}; rep.push({line:raw,ok:cabled,msg:dev.name+' '+shortPort(port)+' = '+ip+(pfx!==null?'/'+pfx:'')+remap+(cabled?'':' — NOT USED: '+shortPort(port)+' has no cable on the canvas. Check the port name against your drawing')+pubNote}); return; }
    rep.push({line:raw,ok:false,msg:'no IP address found in this line'}); });
  return rep; }

/* ================= ASSUME SUBNETS FOR BLANK LINKS ================= */
function assume(st){ var C=analyse(st), n=0, used={}, fixed=0;
  /* an address typed with no mask ("Suitable Mask") keeps its address: the link gets /30, a shared segment /29 */
  C.segs.forEach(function(s){ if(s.net||s.kind==='wan'||s.kind==='vlan') return; s.members.forEach(function(m){ var g=st.addr[m.key]; if(g&&ip2n(g.ip)!==null&&!String(g.p||'').trim()){ g.p=(s.members.length===2&&!s.hosts.length)?'30':'29'; g.pAssumed=true; fixed++; } }); });
  if(fixed){ C=analyse(st); n+=fixed; }
  C.segs.forEach(function(s){ if(s.net) used[s.net.key]=1; });
  function pick(gen){ for(var i=0;i<250;i++){ var c=gen(i); if(c&&!used[c.key]&&!C.segs.some(function(s){return s.net&&(inNet(c.netn,s.net)||inNet(s.net.netn,c));})){ used[c.key]=1; return c; } } return null; }
  C.segs.forEach(function(s){ if(s.net||s.kind==='wan') return;
    if(s.kind==='vlan'){ var v=+s.vlan, c=pick(function(i){ return mk('192.168.'+(((v||1)+i)%255)+'.0',24); }); if(!c) return; var vi=st.vlans[s.vlan]=st.vlans[s.vlan]||{}; vi.gw=n2ip(c.netn+1); vi.prefix='24'; vi.assumed=true; n++; return; }
    if(!s.members.length) return;
    /* "without the use of NAT": the web server's subnet is the public block itself (PY8, Set 4) */
    var pb=C.A&&C.A.pub, wh=s.hosts.filter(function(m){ return m.d.cfg.roles&&m.d.cfg.roles.web&&m.d.cfg.webPublic!==false; })[0];
    if(pb&&wh&&!used[pb.key]&&C.edges.some(function(e){return e.cfg&&e.cfg.noNat;})&&s.rm.length){ used[pb.key]=1; var gwm=s.rm.slice().sort(function(a,b){return nameSort(a.d,b.d);})[0]; st.addr[gwm.key]={ip:pb.first,p:String(pb.p),assumed:true}; if(!String((st.addr[wh.key]||{}).ip||'').trim()) st.addr[wh.key]={ip:pb.last,p:String(pb.p),assumed:true}; n++; return; }
    var p2p=(s.rm.length===2&&!s.hosts.length), c2=p2p?pick(function(i){ return mk('10.255.'+Math.floor(i/64)+'.'+((i%64)*4),30); }):pick(function(i){ return mk('172.16.'+(i+1)+'.0',29); }); if(!c2) return;
    var ord={fw:0,router:1,l3sw:2}, first=s.rm.slice().sort(function(a,b){return (ord[a.d.type]-ord[b.d.type])||nameSort(a.d,b.d);})[0]||s.members[0];
    st.addr[first.key]={ip:n2ip(c2.netn+1),p:String(c2.p),assumed:true}; n++; });
  return n; }

/* ================= PRESETS ================= */
function preset(which,pt){ var st=newState(); if(pt) st.platform='pt';
  var RM={'G0/0/0':'G0/0','G0/0/1':'G0/1','G0/1/1':'G0/1'};
  function pm(d,port){ if(!pt||!port) return port; if(isSwitch(d)) return port.replace(/^G1\/0\//,'Fa0/'); if(d.type==='fw') return port.replace(/^E1\//,'G1/'); if(d.type==='router') return RM[port]||port; return port; }
  function dv(type,name,x,y){ return addDevice(st,type,x,y,name); }
  function cb(a,ap,b,bp){ var A=devByName(st,a), B=devByName(st,b); return addCable(st,A.id,ap?expandPort(pm(A,ap)):hostPort(st,A),B.id,bp?expandPort(pm(B,bp)):hostPort(st,B)); }
  function rng(sw,ports,vlan,flags){ var r=rangeDef(); r.ports=pm(devByName(st,sw),ports); r.vlan=String(vlan); (flags||[]).forEach(function(f){ r.d[f]=true; }); devByName(st,sw).cfg.ranges.push(r); }
  function ad(dev,port,ip,p){ var d=devByName(st,dev); st.addr[d.id+'|'+(port?expandPort(pm(d,port)):'NIC')]={ip:ip,p:String(p)}; }
  var q1=/A1|A3/.test(which), q2=/A2|A3/.test(which);
  if(q1){ dv('router','R1',110,70); dv('l2sw','SW2',330,70); dv('l3sw','DSW1',190,220); dv('l3sw','DSW2',470,220); dv('l2sw','SW1',330,370); dv('pc','PC-A',330,500);
    cb('R1','G0/0/1','SW2','G1/0/1'); cb('SW2','G1/0/12','DSW1','G1/0/13'); cb('SW2','G1/0/13','DSW2','G1/0/13'); cb('DSW1','G1/0/12','DSW2','G1/0/12'); cb('DSW1','G1/0/1','SW1','G1/0/1'); cb('DSW2','G1/0/24','SW1','G1/0/24'); cb('PC-A',null,'SW1','G1/0/2');
    rng('SW1','G1/0/2-11',10,['starv']); rng('SW1','G1/0/13-23',20,['dai']); devByName(st,'R1').cfg.dhcpServer=true;
    st.vlans['10']={gw:'192.168.10.1',prefix:'24',dns:'8.8.8.8',mode:'dhcp'}; st.vlans['20']={gw:'192.168.20.1',prefix:'24',dns:'8.8.8.8',mode:'dhcp'}; ad('R1','G0/0/1','192.168.30.81',29); }
  if(q2){ dv('fw','FW1',640,70); dv('router','R2',830,70); dv('isp','ISP',830,230); dv('pc','PC-B',640,230);
    cb('FW1','E1/1','R2','G0/0/1'); cb('R2','G0/0/0','ISP',null); cb('FW1','E1/3','PC-B',null);
    devByName(st,'PC-B').cfg.roles.web=true; ad('FW1','E1/1','192.168.40.101',30); ad('PC-B',null,'192.168.50.202',29); devByName(st,'FW1').cfg.slow=true; devByName(st,'R2').cfg.antiSpoof=true; }
  if(which==='A3') cb('SW2','G1/0/2','FW1','E1/2');
  if(which==='B'){ dv('pc','PC-A',110,470); dv('l2sw','SW1',150,340); dv('l2sw','SW2',390,340); dv('pc','PC-B',430,470); dv('l3sw','DSW1',270,180); dv('fw','FW1',520,180); dv('server','PC-C',520,50); dv('server','Web',520,330); dv('router','R1',730,180); dv('isp','ISP',880,180);
    cb('DSW1','G1/0/1','FW1','E1/3'); cb('DSW1','G1/0/2','SW1','G1/0/1'); cb('DSW1','G1/0/3','SW2','G1/0/1'); cb('SW1','G1/0/2','SW2','G1/0/2'); cb('SW1','G1/0/3','PC-A',null); cb('SW2','G1/0/5','PC-B',null);
    cb('FW1','E1/1','R1','G0/0/1'); cb('FW1','E1/2','Web',null); cb('FW1','E1/4','PC-C',null); cb('R1','G0/0/0','ISP',null);
    rng('SW1','G1/0/3',10,['dai']); rng('SW2','G1/0/5',20,['ipsgm']);
    var pc=devByName(st,'PC-C'); pc.cfg.roles.dhcp=true; pc.cfg.roles.tacacs=true; devByName(st,'Web').cfg.roles.web=true;
    st.vlans['10']={gw:'10.1.1.1',prefix:'24',dns:'',mode:'dhcp',assumed:true}; st.vlans['20']={gw:'10.1.2.1',prefix:'24',dns:'',mode:'dhcp',assumed:true};
    ad('FW1','E1/1','192.168.40.101',30); ad('FW1','E1/2','192.168.50.201',29); ad('Web',null,'192.168.50.202',29); ad('FW1','E1/3','172.16.5.1',30); ad('FW1','E1/4','172.16.5.17',29); ad('PC-C',null,'172.16.5.18',29);
    Object.keys(st.addr).forEach(function(k){ st.addr[k].assumed=true; });
    var a=devByName(st,'R1').cfg.t3.aaa; a.on=true; a.srv='tac'; a.scope='con'; }
  return st; }

E.ip2n=ip2n; E.n2ip=n2ip; E.mk=mk; E.parseCidr=parseCidr; E.parsePrefix=parsePrefix; E.expandPort=expandPort; E.shortPort=shortPort; E.parseRange=parseRange; E.partsText=partsText; E.appx=appx;
E.MODELS=MODELS; E.portsFor=portsFor; E.newState=newState; E.normalise=normalise; E.addDevice=addDevice; E.addCable=addCable; E.removeDevice=removeDevice; E.devByName=devByName; E.hostPort=hostPort; E.usedPorts=usedPorts; E.nextName=nextName;
E.rangeDef=rangeDef; E.cfgDef=cfgDef; E.SECRETS=SECRETS; E.isSwitch=isSwitch; E.isHost=isHost; E.isCfg=isCfg; E.serverish=serverish; E.getPath=getPath; E.setPath=setPath;
E.usableWord=usableWord; E.analyse=analyse; E.run=run; E.snapshot=snapshot; E.detect=detect; E.applyTable=applyTable; E.assume=assume; E.preset=preset; E.diffCfg=diffCfg; E.aclRule=aclRule;
if(typeof module!=='undefined'&&module.exports) module.exports=E; else root.ENG=E;
})(typeof window!=='undefined'?window:this);
