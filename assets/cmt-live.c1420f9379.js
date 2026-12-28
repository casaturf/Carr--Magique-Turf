(function(){
  var BASE='https://cmt-live.casaturf007.workers.dev/live/sorec/';
  var BASEP='https://cmt-live.casaturf007.workers.dev/live/pmu/';
  var PAS=60000,FIGE=30*60000;
  var p=decodeURIComponent(location.pathname);
  var md=p.match(/(\d{4}-\d{2}-\d{2})\/[^\/]*$/);
  if(!md)return;
  var date=md[1],code=null,m;
  if((m=p.match(/sorec_([RS]\d+)_(C\d+)_[a-z]+\.html$/i)))code=m[1].toUpperCase()+m[2].toUpperCase();
  else if((m=p.match(/[^\/]*?(R\d+C\d+)\.html$/i)))code=m[1].toUpperCase();
  if(!code)return;
  var sorecSeule=/sorec_[RS]\d+_C\d+_[a-z]+\.html$/i.test(p);
  var jp=new Date(date+'T12:00:00'),now=new Date();
  if(isNaN(jp)||Math.abs(now-jp)>36*3600*1000)return;

  function txt(c){return (c.textContent||'').replace(/[▲▼]/g,'').replace(/\s+/g,' ').trim();}
  function cibles(){
    var out=[];
    [].forEach.call(document.querySelectorAll('table'),function(t){
      var hr=t.tHead&&t.tHead.rows.length?t.tHead.rows[0]:t.rows[0];
      if(!hr)return;
      var iS=-1,iE=-1,iN=-1;
      for(var i=0;i<hr.cells.length;i++){
        var h=txt(hr.cells[i]);
        if(iS<0&&/sorec/i.test(h)&&!/^[ée]vol/i.test(h))iS=i;
        else if(iS>=0&&iE<0&&i===iS+1&&/^[ée]vol/i.test(h))iE=i;
        if(iN<0&&/^N°?$/i.test(h))iN=i;
      }
      if(iS<0||iN<0)return;
      var corps=t.tBodies.length?[].slice.call(t.tBodies[0].rows):[].slice.call(t.rows,1);
      var dec=2;
      for(var k=0;k<corps.length;k++){var c=corps[k].cells[iS];if(!c)continue;var v=txt(c).match(/^\d+(?:[.,](\d+))?$/);if(v){dec=v[1]?v[1].length:0;break;}}
      out.push({t:t,iS:iS,iE:iE,iN:iN,dec:Math.min(Math.max(dec,1),2)});
    });
    return out;
  }
  function ciblesPMU(){
    var out=[];
    if(sorecSeule)return out;
    [].forEach.call(document.querySelectorAll('table'),function(t){
      var hr=t.tHead&&t.tHead.rows.length?t.tHead.rows[0]:t.rows[0];
      if(!hr)return;
      var iC=-1,iN=-1;
      for(var i=0;i<hr.cells.length;i++){
        var h=txt(hr.cells[i]);
        if(iC<0&&/^cote( pmu)?$/i.test(h))iC=i;
        if(iN<0&&/^N°?$/i.test(h))iN=i;
      }
      if(iC>=0&&iN>=0)out.push({t:t,iC:iC,iN:iN});
    });
    return out;
  }
  var bandeau=null,majS='',majP='',finS=false,finP=false;
  function afficherBandeau(t){
    if(!bandeau){
      if(!t)return;
      bandeau=document.createElement('div');
      bandeau.id='cmt-live-bandeau';
      bandeau.style.cssText='margin:6px 0 10px;padding:6px 10px;border-radius:8px;background:#1A0A0A;border:1px solid #FF4D4D;color:#FFD700;font-size:12px;font-weight:bold;text-align:center';
      var ref=t.closest('.main-section')||t;
      ref.parentNode.insertBefore(bandeau,ref);
    }
    var fini=(!majS||finS)&&(!majP||finP),txtB;
    if(majS&&majP)txtB=(fini?'🏁 Cotes au départ':'🔴 Cotes en direct')+' — PMU '+majP+' · Sorec '+majS;
    else if(majP)txtB=(fini?'🏁 Cotes PMU au départ':'🔴 Cotes PMU en direct')+' — MAJ '+majP;
    else txtB=(fini?'🏁 Cotes Sorec au départ':'🔴 Cotes Sorec en direct')+(majS?' — MAJ '+majS:'');
    bandeau.textContent=txtB;
  }
  function colonneEvolPMU(tb){
    var t=tb.t,hr=t.tHead&&t.tHead.rows.length?t.tHead.rows[0]:t.rows[0];
    if(!hr||!hr.cells[tb.iC])return;
    var nx=hr.cells[tb.iC+1];
    if(nx&&nx.getAttribute('data-evp'))return;
    var hc=hr.cells[tb.iC],th=document.createElement(hc.tagName);
    th.className=hc.className;th.style.cssText=hc.style.cssText;th.setAttribute('data-evp','1');
    th.textContent='Évol PMU';
    hr.insertBefore(th,hc.nextSibling);
    var lignes=[].slice.call(t.rows).filter(function(r){return r!==hr&&r.cells.length>tb.iC;});
    lignes.forEach(function(r){
      var ref=r.cells[tb.iC],td=document.createElement(ref.tagName);
      td.className=ref.className;td.style.cssText=ref.style.cssText;td.setAttribute('data-evp','1');
      td.textContent='—';
      r.insertBefore(td,ref.nextSibling);
    });
    if(t._orig&&window.cmtOrdonner){
      var sp=document.createElement('span');sp.className='cmt-tri';sp.textContent=' ▲▼';sp.style.cssText='font-size:10px;opacity:.6';
      th.appendChild(sp);th.style.cursor='pointer';th.style.userSelect='none';th.title='Cliquer pour trier';
      th.addEventListener('click',function(){
        var i=th.cellIndex;
        t._dir=(t._col===i)?(t._dir===1?-1:(t._dir===-1?0:1)):1;t._col=i;
        window.cmtOrdonner(t);
        [].forEach.call(hr.cells,function(h2,j){var s=h2.querySelector('.cmt-tri');if(!s)return;
          var on=(j===i&&t._dir!==0);s.textContent=on?(t._dir===1?' ▲':' ▼'):' ▲▼';s.style.opacity=on?'1':'.6';});
      });
    }
  }
  function fmtPMU(v){var x=Math.round(Number(v)*10)/10;return (x%1===0)?String(x):x.toFixed(1);}
  function appliquerPMU(d){
    if(!d||!d.c)return;
    var tabs=ciblesPMU();
    if(!tabs.length)return;
    tabs.forEach(function(tb){
      colonneEvolPMU(tb);
      var corps=tb.t.tBodies.length?[].slice.call(tb.t.tBodies[0].rows):[].slice.call(tb.t.rows,1);
      corps.forEach(function(tr){
        var cn=tr.cells[tb.iN],cc=tr.cells[tb.iC];
        if(!cn||!cc)return;
        var n=(txt(cn).match(/\d+/)||[])[0];
        if(!n||!d.c[n])return;
        var v=d.c[n],cote=v[0],prec=v[1],part=v[3];
        if(part===0){cc.textContent='NP';cc.style.color='#888';cc.setAttribute('data-v','');var c0=tr.cells[tb.iC+1];if(c0&&c0.getAttribute('data-evp'))c0.textContent='—';return;}
        if(!cote)return;
        cc.textContent=fmtPMU(cote);
        cc.setAttribute('data-v',String(cote));
        var ce=tr.cells[tb.iC+1];
        if(ce&&ce.getAttribute('data-evp')){
          if(prec&&Math.abs(cote-prec)>=0.05){
            var df=cote-prec,sp=document.createElement('span');
            sp.style.color=df<0?'#00FF88':'#FF6B6B';
            sp.textContent=(df<0?'▼':'▲')+Math.abs(df).toFixed(1);
            ce.textContent='';ce.appendChild(sp);ce.setAttribute('data-v',df.toFixed(2));
          }else{ce.textContent='—';ce.removeAttribute('data-v');}
        }
      });
    });
    majP=d.maj||majP;
    afficherBandeau(tabs[0].t);
  }
  function appliquer(d){
    if(!d||!d.c)return;
    var tabs=cibles();
    if(!tabs.length)return;
    tabs.forEach(function(tb){
      var corps=tb.t.tBodies.length?[].slice.call(tb.t.tBodies[0].rows):[].slice.call(tb.t.rows,1);
      corps.forEach(function(tr){
        var cn=tr.cells[tb.iN],cs=tr.cells[tb.iS];
        if(!cn||!cs)return;
        var n=(txt(cn).match(/\d+/)||[])[0];
        if(!n||!d.c[n])return;
        var v=d.c[n],cote=v[0],prec=v[1],part=v[3];
        // 16/12 : Sorec seule - sans cote precedente et egale a la cote d'ouverture = pas encore de vraie cote Sorec
        if(sorecSeule&&part!==0&&!prec&&v[2]&&cote&&Math.abs(Number(cote)-Number(v[2]))<1e-9)return;
        if(!cs.hasAttribute('data-coul'))cs.setAttribute('data-coul',cs.style.color||'');
        if(part===0){cs.textContent='NP';cs.style.color='#888';}
        else if(cote){cs.textContent=Number(cote).toFixed(tb.dec);cs.style.color=cs.getAttribute('data-coul');}
        else return;
        cs.setAttribute('data-v',part===0?'':String(cote||''));
        if(tb.iE>=0&&tr.cells[tb.iE]){
          var ce=tr.cells[tb.iE];
          if(part!==0&&cote&&prec){
            var df=cote-prec,sp=document.createElement('span');
            if(Math.abs(df)<0.05){sp.style.color='#888';sp.textContent='=';}
            else if(df<0){sp.style.color='#00FF88';sp.textContent='▼'+Math.abs(df).toFixed(1);}
            else{sp.style.color='#FF6B6B';sp.textContent='▲'+df.toFixed(1);}
            ce.textContent='';ce.appendChild(sp);ce.setAttribute('data-v',df.toFixed(2));
          }else{ce.textContent='—';ce.removeAttribute('data-v');}
        }
      });
    });
    if(sorecSeule)tabs.forEach(reclasser);
    majS=d.maj||majS;
    afficherBandeau(tabs[0].t);
  }
  // 16/12 : pages Sorec seules - classement retrie sur la cote du moment, rang renumerote (non-partants : rang -)
  function colRg(t){
    var hr=t.tHead&&t.tHead.rows.length?t.tHead.rows[0]:t.rows[0];
    if(!hr)return -1;
    for(var i=0;i<hr.cells.length;i++){if(/^rg$/i.test(txt(hr.cells[i])))return i;}
    return -1;
  }
  function coteLigne(ro,iS){
    var c=ro.cells[iS];if(!c)return null;
    var v=c.getAttribute('data-v');if(v===null)v=txt(c);
    v=parseFloat(String(v).replace(',','.'));
    return v>0?v:null;
  }
  function colOuv(t){
    var hr=t.tHead&&t.tHead.rows.length?t.tHead.rows[0]:t.rows[0];
    if(!hr)return -1;
    for(var i=0;i<hr.cells.length;i++){if(/^cote ouv/i.test(txt(hr.cells[i])))return i;}
    return -1;
  }
  function estNP(ro,iS){var c=ro.cells[iS];return ro.classList.contains('cmt-r-np')||(c&&txt(c)==='NP');}
  function cleTri(tb){
    // 16/12 : cote Sorec si au moins la moitie des partants en a une, sinon cote d'ouverture
    var t=tb.t,iO=colOuv(t),rows=t._orig?t._orig:[].slice.call(t.tBodies[0].rows),np=0,lv=0;
    rows.forEach(function(ro){if(estNP(ro,tb.iS))return;np++;if(coteLigne(ro,tb.iS)!==null)lv++;});
    var surS=iO<0||lv*2>=np;
    var note=document.getElementById('cmt-so-note');
    if(iO>=0){
      if(!note&&!surS){note=document.createElement('div');note.id='cmt-so-note';
        note.style.cssText='margin:0 0 8px;padding:6px 10px;border:1px solid #ff9800;border-radius:8px;color:#ffb74d;font-size:12px';
        t.parentNode.insertBefore(note,t);}
      if(note){note.style.display=surS?'none':'';note.textContent="Classement sur la cote d'ouverture : cote Sorec en direct disponible pour "+lv+' partant(s) sur '+np+'.';}
    }
    return function(ro){if(estNP(ro,tb.iS))return null;
      if(surS)return coteLigne(ro,tb.iS);
      var c=ro.cells[iO];if(!c)return null;var v=parseFloat(txt(c).replace(',','.'));return v>0?v:null;};
  }
  function numeroter(tb){
    var t=tb.t,iR=colRg(t);
    if(t.getAttribute('data-ordre')==='note')return;
    if(iR<0||!t.tBodies.length)return;
    var cle=cleTri(tb),lignes=t._orig?t._orig.slice():[].slice.call(t.tBodies[0].rows),k=0;
    lignes.forEach(function(ro){
      var c=ro.cells[iR];if(!c)return;
      var ok=cle(ro)!==null&&!ro.classList.contains('cmt-r-np');
      if(ok)k++;
      c.textContent=ok?String(k):'—';
      ro.style.background=ok&&k===1?'#0D2000':(ok&&k<=3?'#0A1A00':'');
      var cn=ro.cells[tb.iN];if(cn)cn.style.color=ok&&k===1?'#00FF88':(ok&&k<=3?'#4CAF50':'#C8A882');
    });
  }
  function reclasser(tb){
    var t=tb.t;
    if(t.getAttribute('data-ordre')==='note')return;   // 16/12 : Numeros cles Sorec - ordre de la note, fixe
    if(colRg(t)<0||!t.tBodies.length)return;
    var b=t.tBodies[0],base=t._orig?t._orig.slice():[].slice.call(b.rows),cle=cleTri(tb),iO=colOuv(t);
    var l=base.map(function(ro,k){var o=iO>=0&&ro.cells[iO]?parseFloat(txt(ro.cells[iO]).replace(',','.')):NaN;
      return {r:ro,k:k,v:cle(ro),np:estNP(ro,tb.iS),o:o>0?o:999};});
    l.sort(function(a,z){
      if(a.np!==z.np)return a.np?1:-1;
      if((a.v===null)!==(z.v===null))return a.v===null?1:-1;
      return (a.v===null?a.o-z.o:a.v-z.v)||a.k-z.k;});
    var nv=l.map(function(x){return x.r;});
    if(t._orig){t._orig=nv;if(window.cmtOrdonner)window.cmtOrdonner(t);}
    else nv.forEach(function(ro){b.appendChild(ro);});
    numeroter(tb);
  }
  // 16/12 : pages Sorec seules - rideau "Rapports Sorec" (champ rap.s du direct Sorec), affiche des l'arrivee
  var SORAP_OPEN=false;
  function soNb(v){var x=Number(v);if(!(x===x))return String(v);var t=x.toFixed(2).split('.');t[0]=t[0].replace(/\B(?=(\d{3})+(?!\d))/g,' ');return t.join(',')+' Dh';}
  function soEsc(v){return String(v==null?'':v).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function soRap(d){
    if(!d||!d.arr||!d.arr.length)return;
    var box=document.getElementById('so-rap');
    if(!box){
      box=document.createElement('div');box.id='so-rap';box.style.cssText='margin:10px 0 12px';
      var ar=document.querySelector('.arrivee-box'),ms=document.querySelector('.main-section');
      if(ar&&ar.parentNode)ar.parentNode.insertBefore(box,ar.nextSibling);
      else if(ms&&ms.parentNode)ms.parentNode.insertBefore(box,ms);
      else return;
    }
    var s=d.rap&&d.rap.s,corps;
    if(s&&s.length){
      corps='<table data-nosort="1" style="width:100%;border-collapse:collapse;font-size:13px;margin-top:6px"><tr style="color:#8aa"><th style="text-align:left;padding:3px 8px">Jeu</th><th style="text-align:left;padding:3px 8px">Combinaison</th><th style="text-align:right;padding:3px 8px">Rapport (Dh)</th></tr>';
      s.forEach(function(b){(b.l||[]).forEach(function(l,i){
        corps+='<tr style="'+(i===0?'border-top:1px solid #2b3240':'')+'"><td style="padding:3px 8px;font-weight:bold;text-align:left">'+(i===0?soEsc(b.j)+(b.m?' <small style="color:#9fb3c8;font-weight:normal">mise '+soEsc(b.m)+' Dh</small>':''):'')+'</td>'
          +'<td style="padding:3px 8px;color:#ffd54f;font-weight:bold;text-align:left">'+soEsc(l[0])+'</td><td style="padding:3px 8px;text-align:right;color:'+(typeof l[1]==='number'?'#81c784':'#e57373')+';font-weight:bold">'+(typeof l[1]==='number'?soNb(l[1]):soEsc(l[1]))+'</td></tr>';});});
      corps+='</table>';
    }else{
      var tard=d.t&&Date.now()>Number(d.t)+180*60000;
      corps='<div style="color:#9fb3c8;font-size:12px;padding:6px 0">'+(tard?'Rapports Sorec non disponibles.':'En attente des rapports Sorec…')+'</div>';
    }
    box.innerHTML='<details id="so-rap-d"'+(SORAP_OPEN?' open':'')+' style="background:#11151c;border:1px solid #ff9800;border-radius:10px;padding:6px 12px">'
      +'<summary style="cursor:pointer;color:#ff9800;font-weight:bold;font-size:15px">💰 Rapports Sorec</summary>'+corps+'</details>';
    var dd=document.getElementById('so-rap-d');if(dd)dd.addEventListener('toggle',function(){SORAP_OPEN=dd.open;});
  }
  function renumeroterPlusTard(){setTimeout(function(){cibles().forEach(numeroter);},60);}
  var ORDRE=['simple gagnant','simple placé','jumelé gagnant','jumelé placé','jumelé ordre','trio','trio ordre','tiercé','quarté','quinté+','multi'];
  function nomJeu(s){return String(s||'').replace(/Jumele(?!é)/ig,'Jumelé').replace(/Tierce(?!é)/ig,'Tiercé').replace(/Quarte(?!é)/ig,'Quarté').replace(/Quinte(?!é)/ig,'Quinté').replace(/Place(?!é)/ig,'Placé').trim();}
  function coulJeu(n){var s=n.toLowerCase();
    if(s.indexOf('simple')===0)return['#5E2B97','#fff'];
    if(s.indexOf('jumel')===0)return['#E8651A','#fff'];
    if(s.indexOf('trio')===0)return['#E5A800','#000'];
    if(s.indexOf('tierc')===0)return['#2E9E3A','#fff'];
    if(s.indexOf('quart')===0)return['#1565C0','#fff'];
    if(s.indexOf('quint')===0)return['#C62828','#fff'];
    if(s.indexOf('multi')===0)return['#D81B8C','#fff'];
    return['#444','#fff'];}
  var barre=null;
  function afficherJeux(j){
    if(barre||!j||!j.length)return;
    var noms=j.map(nomJeu).filter(function(x){return x;});
    if(!noms.length)return;
    noms.sort(function(a,b){var ia=ORDRE.indexOf(a.toLowerCase()),ib=ORDRE.indexOf(b.toLowerCase());return (ia<0?99:ia)-(ib<0?99:ib);});
    barre=document.createElement('div');
    barre.id='cmt-jeux-sorec';
    barre.style.cssText='margin:6px auto 10px;padding:8px 12px;border-radius:10px;background:#111;border:1px solid #C1272D;text-align:center;max-width:1100px';
    var t=document.createElement('div');
    t.textContent='🇲🇦 JEUX SOREC';
    t.style.cssText='color:#FFD700;font-weight:bold;font-size:13px;margin-bottom:6px';
    barre.appendChild(t);
    var w=document.createElement('div');
    w.style.cssText='display:flex;flex-wrap:wrap;gap:6px;justify-content:center';
    noms.forEach(function(n){var c=coulJeu(n),sp=document.createElement('span');sp.textContent=n;sp.style.cssText='background:'+c[0]+';color:'+c[1]+';padding:4px 10px;border-radius:8px;font-size:12px;font-weight:bold;font-style:italic';w.appendChild(sp);});
    barre.appendChild(w);
    var h=document.querySelector('.header');
    if(sorecSeule&&h){
      var bas=noms.map(function(x){return x.toLowerCase();});
      [].forEach.call(h.querySelectorAll('div'),function(dv){
        var e=dv.children;if(!e.length)return;
        for(var i=0;i<e.length;i++){if(e[i].tagName!=='SPAN'||bas.indexOf(nomJeu(e[i].textContent).toLowerCase())<0)return;}
        if(dv.parentNode)dv.parentNode.removeChild(dv);
      });
    }
    if(h&&h.parentNode)h.parentNode.insertBefore(barre,h.nextSibling);
    else document.body.insertBefore(barre,document.body.firstChild);
  }
  function marquerNP(d){
    if(!d||!d.c)return;
    var ks=Object.keys(d.c),np=ks.filter(function(n){return d.c[n]&&d.c[n][3]===0;});
    if(!np.length||np.length*2>ks.length)return;
    var K='fvnp_'+date+'_'+code,o={};
    try{o=JSON.parse(localStorage.getItem(K)||'{}')||{};}catch(e){o={};}
    var ch=false;
    np.forEach(function(n){if(!o[n]){o[n]=1;ch=true;}});
    if(!ch)return;
    try{localStorage.setItem(K,JSON.stringify(o));}catch(e){return;}
    try{window.dispatchEvent(new StorageEvent('storage',{key:K}));}catch(e){}
  }
  var timer=null,fini=false,avecTable=false,absS=false,absP=sorecSeule;
  function lireJ(u){
    return fetch(u+date+'/'+code+'.json?m='+Math.floor(Date.now()/30000),{cache:'no-store'}).then(function(r){
      if(r.status===404)return {absent:true};
      return r.ok?r.json():null;
    }).catch(function(){return null;});
  }
  function verifierFin(){
    if((finS||finP)&&(finS||absS)&&(finP||absP)){fini=true;if(timer)clearInterval(timer);}
  }
  function charger(){
    if(fini||document.hidden)return;
    if(!avecTable&&barre)return;
    lireJ(BASE).then(function(d){
      if(!d)return;
      if(d.absent){absS=true;verifierFin();return;}
      absS=false;
      afficherJeux(d.j);
      marquerNP(d);
      appliquer(d);
      if(sorecSeule&&d.arr&&d.arr.length&&!document.querySelector('.so-arr-gen'))arAfficher(d.arr,!!d.off);   // 16/12 : arrivee Sorec en direct
      if(sorecSeule)try{soRap(d);}catch(e){}
      if(sorecSeule){if((d.statut==='OFFICIAL'&&d.arr&&d.arr.length&&d.rap&&d.rap.s&&d.rap.s.length)||(d.t&&Date.now()>d.t+180*60000))finS=true;}   // 16/12 : on attend arrivee + rapports (3 h max)
      else if(d.statut==='OFFICIAL'||d.fin===1||(d.t&&Date.now()>d.t+FIGE))finS=true;
      afficherBandeau(null);
      verifierFin();
    });
    if(sorecSeule)return;
    lireJ(BASEP).then(function(d){
      if(!d)return;
      if(d.absent){absP=true;verifierFin();return;}
      absP=false;
      marquerNP(d);
      appliquerPMU(d);
      if(d.statut==='FIN'||(d.t&&Date.now()>d.t+FIGE))finP=true;
      afficherBandeau(null);
      verifierFin();
    });
  }
  // ===== COMPTE A REBOURS (ajout 22/11/2026) : depart reel (PMU, retards compris) / statut, toutes les pages de course =====
  var cr=null,crDep=null,crParti=null,crFin=false,crT1=null,crT2=null;
  function crPlacer(){
    if(cr)return true;
    if(document.getElementById('chrono')||document.getElementById('cmt-compte-rebours'))return false;
    cr=document.createElement('div');cr.id='cmt-compte-rebours';
    cr.style.cssText='margin:8px auto 10px;padding:8px 14px;border-radius:10px;background:#111;border:2px solid #00B4D8;color:#00B4D8;font-size:16px;font-weight:bold;text-align:center;max-width:720px';
    var nb=document.querySelector('.nav-buttons');
    if(nb&&nb.parentNode){nb.parentNode.insertBefore(cr,nb.nextSibling);return true;}
    var ms=document.querySelector('.main-section');
    if(ms&&ms.parentNode){ms.parentNode.insertBefore(cr,ms);return true;}
    cr=null;return false;
  }
  function crMmss(ms){ms=Math.abs(ms);var t=Math.floor(ms/1000),h=Math.floor(t/3600),m=Math.floor(t%3600/60),x=t%60;
    return (h?h+':'+(m<10?'0':''):'')+m+':'+(x<10?'0':'')+x;}
  function crHeure(t){return new Date(t).toTimeString().slice(0,5);}
  function crCouleur(c){cr.style.color=c;cr.style.borderColor=c;}
  function crAfficher(){
    if(!crDep&&!crParti)return;
    if(!crPlacer())return;
    if(crParti){crCouleur('#00FF88');cr.textContent=sorecSeule?'🏁 Parti · départ prévu '+crParti:'🏁 Parti à '+crParti;return;}
    var r=crDep-Date.now();
    if(r>0){crCouleur(r<=2*60000?'#FF4D4D':(r<=5*60000?'#FFA726':'#00B4D8'));
      cr.textContent='⏳ Départ dans '+crMmss(r)+'   ·   départ '+crHeure(crDep);}
    else{crCouleur('#FF4D4D');cr.textContent='⚠️ Départ en retard : +'+crMmss(r)+'   ·   prévu '+crHeure(crDep);}
  }
  function crLire(){
    if(crFin||document.hidden)return;
    lireJ(sorecSeule?BASE:BASEP).then(function(d){
      if(!d||d.absent)return;
      if(d.t)crDep=Number(d.t);
      var parti=sorecSeule?(d.statut==='RUNNING'||d.statut==='OFFICIAL'||d.statut==='FINISHED'||d.fin===1):(d.statut==='FIN');
      if(parti){crParti=sorecSeule?crHeure(d.t||Date.now()):(d.maj||crHeure(d.t||Date.now()));crFin=true;}   // 16/12 : Sorec seule = heure prevue
      crAfficher();
      if(crFin&&crT1){clearInterval(crT1);crT1=null;}
    });
  }
  function crDemarrer(){
    if(document.getElementById('chrono'))return;   // page Choix Final VIP : compte a rebours deja present
    crLire();
    crT1=setInterval(crLire,30000);
    crT2=setInterval(function(){if(!crParti)crAfficher();},1000);
    document.addEventListener('visibilitychange',function(){if(!document.hidden)crLire();});
  }
  // ===== ARRIVEE EN DIRECT (ajout 13/12/2026) : arrivee provisoire / officielle lue dans le direct PMU (arr, off) =====
  var arT=null,arFin=false;
  function arBox(){
    var b=document.querySelector('.arrivee-box');
    if(b)return b;
    b=document.createElement('div');b.className='arrivee-box';
    b.innerHTML='<div class="arrivee-label"></div><div class="arrivee-nums"></div>';
    var ref=document.querySelector('.container .main-section')||document.querySelector('.main-section');
    if(ref&&ref.parentNode){ref.parentNode.insertBefore(b,ref);return b;}
    var nb=document.querySelector('.nav-buttons');
    if(nb&&nb.parentNode){nb.parentNode.insertBefore(b,nb.nextSibling);return b;}
    return null;
  }
  function arAfficher(a,off){
    var b=arBox();if(!b)return;
    var l=b.querySelector('.arrivee-label'),n=b.querySelector('.arrivee-nums'),col=off?'#00FF88':'#FFA726';
    if(l){l.textContent=off?'🏆 ARRIVÉE OFFICIELLE':'🏆 ARRIVÉE PROVISOIRE';l.style.color=col;}
    if(n)n.textContent=a.slice(0,6).join(' - ');
    b.style.borderColor=col;
  }
  function arPlanifier(dep){
    if(arFin)return;
    var att=(dep&&Date.now()<dep-60000)?Math.min(dep-60000-Date.now(),300000):30000;
    arT=setTimeout(arLire,Math.max(att,5000));
  }
  function arLire(){
    if(arT){clearTimeout(arT);arT=null;}
    if(arFin)return;
    if(document.hidden){arPlanifier(null);return;}
    lireJ(BASEP).then(function(d){
      var dep=(d&&d.t)?Number(d.t):null;
      if(d&&!d.absent&&d.arr&&d.arr.length){
        var a=d.arr;
        if(a.length<5)return lireJ(BASE).then(function(s){   // 28/12 : PMU ne donne que 3 numeros (course etrangere) -> arrivee complete de la Sorec si elle commence pareil
          var b=(s&&!s.absent&&s.arr)?s.arr:[];
          var ok=b.length>a.length&&a.every(function(x,i){return String(x)===String(b[i]);});
          if(ok){arAfficher(b,!!(d.off||s.off));if(s.off){arFin=true;return;}}
          else arAfficher(a,!!d.off);
          if(dep&&Date.now()>dep+150*60000){arFin=true;return;}
          arPlanifier(dep);
        });
        arAfficher(a,!!d.off);
        if(d.off){arFin=true;return;}
      }
      if(dep&&Date.now()>dep+150*60000){arFin=true;return;}
      arPlanifier(dep);
    });
  }
  function arDemarrer(){
    if(sorecSeule||document.getElementById('chrono'))return;   // Sorec seule / page Choix Final VIP (deja en direct)
    var l=document.querySelector('.arrivee-box .arrivee-label');
    var nn=document.querySelector('.arrivee-box .arrivee-nums'),nbA=nn?((nn.textContent||'').match(/\d+/g)||[]).length:0;
    if(l&&/OFFICIELLE/i.test(l.textContent||'')&&nbA>=5)return;   // arrivee officielle complete deja ecrite (28/12 : moins de 5 -> on complete avec la Sorec)
    arLire();
    document.addEventListener('visibilitychange',function(){if(!document.hidden&&!arFin)arLire();});
  }
  function demarrer(){
    crDemarrer();
    arDemarrer();
    avecTable=cibles().length>0||ciblesPMU().length>0;
    if(sorecSeule){document.addEventListener('change',renumeroterPlusTard);window.addEventListener('storage',renumeroterPlusTard);}
    charger();
    if(avecTable)timer=setInterval(charger,PAS);
    document.addEventListener('visibilitychange',function(){if(!document.hidden)charger();});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',demarrer);else demarrer();
})();