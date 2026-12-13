/* Duoreels landing · small motion. Respects reduced motion. */
(function(){
var reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;

/* 0. Tiny sound effects (Web Audio, no files). Only after the visitor touches something; can be muted. */
var AC=null, muted=false; try{muted=sessionStorage.getItem("dr-mute")==="1"}catch(e){}
function ac(){ if(muted)return null; if(!AC){var C=window.AudioContext||window.webkitAudioContext; if(!C)return null; AC=new C();} if(AC.state==="suspended")AC.resume(); return AC; }
function tone(f1,f2,dur,type,vol,delay){
  var c=ac(); if(!c)return; var t=c.currentTime+(delay||0), o=c.createOscillator(), g=c.createGain();
  o.type=type||"sine"; o.frequency.setValueAtTime(f1,t); o.frequency.exponentialRampToValueAtTime(Math.max(30,f2),t+dur);
  g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(vol||0.08,t+0.008); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(g); g.connect(c.destination); o.start(t); o.stop(t+dur+0.02);
}
var SFX={
  pick:function(){tone(520,880,0.07,"triangle",0.07)},
  drop:function(){tone(260,120,0.12,"sine",0.12)},
  huh:function(){tone(220,170,0.09,"square",0.03);tone(240,150,0.12,"square",0.03,0.1)},
  tap:function(i){var n=[523.25,659.25,783.99,987.77][i%4];tone(n,n*0.98,0.18,"triangle",0.08)},
  tick:function(){tone(1800,1500,0.02,"square",0.015)},
  ding:function(){tone(880,880,0.25,"sine",0.06);tone(1318.5,1318.5,0.3,"sine",0.04,0.06)}
};
var touched=false; ["pointerdown","keydown"].forEach(function(ev){addEventListener(ev,function(){touched=true},{once:true,capture:true})});
/* mute pill */
var pill=document.createElement("button"); pill.className="sfxpill mono"; pill.type="button";
pill.innerHTML='<span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="slash" aria-hidden="true"></span>';
function lab(){pill.setAttribute("aria-label",muted?"Music off. Turn music on":"Music on. Turn music off"); pill.title=muted?"Music off":"Music on"; pill.setAttribute("aria-pressed",String(!muted)); pill.classList.toggle("off",muted);}
lab(); pill.addEventListener("click",function(){muted=!muted; try{sessionStorage.setItem("dr-mute",muted?"1":"0")}catch(e){} lab(); if(!muted){SFX.ding(); music.start();} else music.stop();});
document.body.appendChild(pill);

/* 0b. Background music: an original, upbeat late-80s hip-hop / house groove (our own, no samples),
   made live with Web Audio, ~112 BPM: punchy kick, clap on 2 and 4, swung 16th hats, a funky
   bass line and short synth stabs, with a riser every 8 bars. It tries to start as soon as the
   page opens; browsers that block sound until a tap start it on the first tap, click, key or touch. */
var music=(function(){
  var on=false, bus=null, timer=null, step=0, next=0, noise=null;
  var BPM=112, S=60/BPM/4; // sixteenth notes
  function hz(m){return 440*Math.pow(2,(m-69)/12)}
  function env(g,t,a,peak,d){g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(0.0001,t+d);}
  function nz(c){ if(!noise){noise=c.createBuffer(1,c.sampleRate*0.5,c.sampleRate);var d=noise.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1;} return noise; }
  function kick(c,t,v){var o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(45,t+0.12);o.connect(g);g.connect(bus);env(g,t,0.003,v||0.9,0.32);o.start(t);o.stop(t+0.35);}
  function clap(c,t){[0,0.012,0.024].forEach(function(o,k){var s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=nz(c);f.type="bandpass";f.frequency.value=1500;f.Q.value=0.8;s.connect(f);f.connect(g);g.connect(bus);env(g,t+o,0.002,k===2?0.45:0.25,k===2?0.22:0.03);s.start(t+o);s.stop(t+o+0.25);});}
  function hat(c,t,v,open){var s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=nz(c);f.type="highpass";f.frequency.value=8000;s.connect(f);f.connect(g);g.connect(bus);env(g,t,0.001,v,open?0.18:0.045);s.start(t);s.stop(t+0.2);}
  function bass(c,m,t,dur){var o=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain();o.type="sawtooth";o.frequency.value=hz(m);f.type="lowpass";f.frequency.setValueAtTime(900,t);f.frequency.exponentialRampToValueAtTime(220,t+dur);o.connect(f);f.connect(g);g.connect(bus);env(g,t,0.005,0.42,dur);o.start(t);o.stop(t+dur+0.05);}
  function stab(c,notes,t){notes.forEach(function(m){var o=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain();o.type="square";o.frequency.value=hz(m);f.type="lowpass";f.frequency.setValueAtTime(2600,t);f.frequency.exponentialRampToValueAtTime(600,t+0.16);o.connect(f);f.connect(g);g.connect(bus);env(g,t,0.004,0.07,0.17);o.start(t);o.stop(t+0.2);});}
  function riser(c,t,len){var s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=nz(c);s.loop=true;f.type="bandpass";f.Q.value=3;f.frequency.setValueAtTime(400,t);f.frequency.exponentialRampToValueAtTime(6000,t+len);s.connect(f);f.connect(g);g.connect(bus);g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.18,t+len);g.gain.exponentialRampToValueAtTime(0.0001,t+len+0.05);s.start(t);s.stop(t+len+0.1);}
  // E minor funk: bars cycle Em7 - Em7 - A7 - Bm7 (one bar each)
  var ROOT=[40,40,45,47], CH=[[64,67,71,74],[64,67,71,74],[64,67,69,73],[62,66,69,74]];
  var BL=[[0,0],[3,0],[6,12],[8,0],[10,10],[11,12],[14,7]]; // [16th, semitones above root]
  function sched(){
    var c=AC; if(!c||!on)return;
    while(next<c.currentTime+0.25){
      var t=next, pos=step%16, bar=Math.floor(step/16), r=ROOT[bar%4], sw=(pos%2)?S*0.16:0;
      if(pos===0||pos===6||pos===10) kick(c,t, pos===0?0.95:0.75);
      if(pos===4||pos===12) clap(c,t);
      hat(c,t+sw, pos%4===2?0.09:0.04, pos===14&&bar%2===1);
      BL.forEach(function(b){ if(b[0]===pos) bass(c,r+b[1],t+sw,S*1.6); });
      if(pos===2||pos===7||(pos===11&&bar%2===0)) stab(c,CH[bar%4],t+sw);
      if(bar%8===7&&pos===0) riser(c,t,S*16);
      step++; next+=S;
    }
  }
  return {
    start:function(){var c=ac(); if(!c||on)return; on=true;
      bus=c.createGain(); var comp=c.createDynamicsCompressor(); comp.threshold.value=-16; comp.ratio.value=4;
      bus.connect(comp); comp.connect(c.destination);
      bus.gain.setValueAtTime(0.0001,c.currentTime); bus.gain.exponentialRampToValueAtTime(0.34,c.currentTime+1.5);
      step=0; next=c.currentTime+0.08; timer=setInterval(sched,60); sched();},
    stop:function(){ if(!on)return; on=false; clearInterval(timer); if(bus&&AC){var b=bus; b.gain.setTargetAtTime(0.0001,AC.currentTime,0.25); setTimeout(function(){try{b.disconnect()}catch(e){}},1200);} },
    playing:function(){return on && AC && AC.state==="running";}
  };
})();
// Start right away when the browser allows it; otherwise on the first tap / click / key / touch.
function kick0(){ if(muted)return; music.start(); setTimeout(function(){ if(!music.playing()) pill.classList.add("nudge"); else pill.classList.remove("nudge"); },400); }
kick0();
["pointerdown","keydown","touchstart"].forEach(function(ev){addEventListener(ev,function(){ if(!muted){ if(AC&&AC.state==="suspended")AC.resume(); music.start(); pill.classList.remove("nudge"); } },{once:true,capture:true,passive:true})});


/* 1. Notes everywhere: drag the bubbles around */
var panel=document.querySelector(".prob .panel");
if(panel){
  var q=panel.querySelector(".big-q"), z=10, moved=0;
  panel.querySelectorAll(".bub").forEach(function(b){
    var base=getComputedStyle(b).transform; base=(base&&base!=="none")?base:"";
    var dx=0,dy=0,sx,sy,on=false,dx0=0,dy0=0;
    b.classList.add("drag");
    var lp=null, px0=0, py0=0;
    function start(e){ on=true; sx=e.clientX-dx; sy=e.clientY-dy; try{b.setPointerCapture(e.pointerId)}catch(_){}
      b.style.zIndex=++z; b.classList.add("held"); SFX.pick(); if(navigator.vibrate)navigator.vibrate(8); }
    b.addEventListener("pointerdown",function(e){
      if(e.pointerType==="touch"){ px0=e.clientX; py0=e.clientY; var ev=e; lp=setTimeout(function(){lp=null; start(ev);},260); return; }
      e.preventDefault(); start(e);
    });
    b.addEventListener("pointermove",function(e){ if(lp&&(Math.abs(e.clientX-px0)>8||Math.abs(e.clientY-py0)>8)){clearTimeout(lp);lp=null;} },true);
    b.addEventListener("touchmove",function(e){ if(on)e.preventDefault(); },{passive:false});
    ["pointerup","pointercancel"].forEach(function(n){b.addEventListener(n,function(){if(lp){clearTimeout(lp);lp=null;}})});
    b.addEventListener("pointermove",function(e){
      if(!on)return;
      var r=panel.getBoundingClientRect(), br=b.getBoundingClientRect(); dx0=dx; dy0=dy;
      dx=e.clientX-sx; dy=e.clientY-sy;
      var ox=br.left-(dx0||0), oy=br.top-(dy0||0);
      dx=Math.max(r.left+6-ox,Math.min(r.right-6-br.width-ox,dx));
      dy=Math.max(r.top+6-oy,Math.min(r.bottom-6-br.height-oy,dy));
      var tilt=Math.max(-8,Math.min(8,(e.movementX||0)*0.6));
      b.style.transform="translate("+dx+"px,"+dy+"px) "+base+" rotate("+tilt+"deg)";
    });
    function end(){
      if(!on)return; on=false; b.classList.remove("held");
      b.style.transform="translate("+dx+"px,"+dy+"px) "+base; SFX.drop();
      if(++moved%2===1&&q&&!reduce){q.classList.remove("shake");void q.offsetWidth;q.classList.add("shake"); setTimeout(SFX.huh,120);}
      panel.classList.add("played");
    }
    b.addEventListener("pointerup",end); b.addEventListener("pointercancel",end);
    b.addEventListener("dblclick",function(){dx=dy=0;b.style.transform="";});
  });
}

/* 2. Timeline: markers pop in one by one, tap a marker to show its note */
var tl=document.querySelector(".tl");
if(tl){
  var marks=[].slice.call(tl.querySelectorAll("i")), notes=[].slice.call(tl.querySelectorAll("span"));
  marks.forEach(function(m,i){
    m.style.setProperty("--d",(i*0.18)+"s"); m.setAttribute("role","button"); m.setAttribute("tabindex","0");
    var n=notes[i]; if(!n)return;
    function pick(){notes.forEach(function(x){x.classList.remove("on")}); marks.forEach(function(x){x.classList.remove("on")}); n.classList.add("on"); m.classList.add("on"); tl.classList.add("picked");}
    m.addEventListener("click",function(){pick();SFX.tap(i)}); m.addEventListener("mouseenter",function(){if(!m.classList.contains("on")){pick(); if(touched)SFX.tap(i);}});
    m.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();pick();}});
  });
}

/* 3. Reveal on scroll + count-up for the pay split */
var els=document.querySelectorAll("section .wrap > h2, section .wrap > .kick, .panel, .dlc, .bar, .tl, .flow > *, .phone, .browser, .step, .duo > *, section .wrap > p");
els.forEach(function(e,i){ if(e.matches(".phone,.browser")) e.classList.add("rv-img"); var sib=e.parentNode?[].indexOf.call(e.parentNode.children,e):0; e.style.setProperty("--rd",(Math.min(sib,4)*0.09)+"s"); });
els.forEach(function(e){e.classList.add("rv")});
function count(el){
  el.querySelectorAll(".bar > div").forEach(function(d,i){ var w=d.style.width; d.style.setProperty("--w",w); d.classList.add("grow"); d.style.setProperty("--gd",(i*0.35)+"s"); });
  var b=el.querySelectorAll(".bar b"); b.forEach(function(x,bi){
    var to=parseInt(x.textContent,10); if(isNaN(to)||reduce)return; var t0=null;
    function step(ts){t0=t0||ts; var p=Math.max(0,Math.min(1,(ts-t0-bi*350)/900)); var v=Math.round(to*(1-Math.pow(1-p,3))); if(touched&&v!==x._v&&v%5===0)SFX.tick(); x._v=v; x.textContent=v+"%"; if(p<1)requestAnimationFrame(step); else if(touched&&to===50)SFX.ding();}
    requestAnimationFrame(step);
  });
}
if("IntersectionObserver" in window&&!reduce){
  var io=new IntersectionObserver(function(es){es.forEach(function(en){
    if(!en.isIntersecting)return; en.target.classList.add("in"); if(en.target.classList.contains("bar"))count(en.target.parentNode); io.unobserve(en.target);
  })},{threshold:0.18,rootMargin:"0px 0px -6% 0px"});
  els.forEach(function(e){io.observe(e)});
}else{els.forEach(function(e){e.classList.add("in")});}

/* 4. Beams + photo wall follow the pointer and the scroll */
var fine=matchMedia("(pointer:fine)").matches;
var scenes=[].slice.call(document.querySelectorAll(".hero,.end"));
if(!reduce){
  scenes.forEach(function(sc){
    var mos=sc.querySelector(".mos"), beams=[].slice.call(sc.querySelectorAll(".beams i"));
    if(fine) sc.addEventListener("pointermove",function(e){
      var r=sc.getBoundingClientRect(), nx=(e.clientX-r.left)/r.width-.5, ny=(e.clientY-r.top)/r.height-.5;
      beams.forEach(function(b){b.style.setProperty("--mx",(nx*-60)+"px")});
      if(mos){mos.style.setProperty("--ry",(nx*6)+"deg");mos.style.setProperty("--rx",(ny*-5)+"deg");}
    });
    sc.addEventListener("pointerleave",function(){beams.forEach(function(b){b.style.setProperty("--mx","0px")}); if(mos){mos.style.setProperty("--ry","0deg");mos.style.setProperty("--rx","0deg");}});
  });
  var ticking=false;
  addEventListener("scroll",function(){ if(ticking)return; ticking=true; requestAnimationFrame(function(){ticking=false;
    scenes.forEach(function(sc){var r=sc.getBoundingClientRect(); if(r.bottom<0||r.top>innerHeight)return;
      var off=(r.top+r.height/2-innerHeight/2)*-0.25; sc.querySelectorAll(".beams i").forEach(function(b){b.style.setProperty("--sy",off+"px")});});
  });},{passive:true});
}

/* 5. Spotlight on cards, tilt on phones (desktop only) */
if(fine&&!reduce){
  document.querySelectorAll(".panel,.dlc,.browser").forEach(function(c){
    c.classList.add("spot");
    c.addEventListener("pointermove",function(e){var r=c.getBoundingClientRect();c.style.setProperty("--px",(e.clientX-r.left)+"px");c.style.setProperty("--py",(e.clientY-r.top)+"px");});
  });
  document.querySelectorAll(".phone,.browser").forEach(function(c){
    c.classList.add("tilt");
    c.addEventListener("pointermove",function(e){var r=c.getBoundingClientRect(),nx=(e.clientX-r.left)/r.width-.5,ny=(e.clientY-r.top)/r.height-.5;
      c.style.setProperty("--ty",(nx*10)+"deg");c.style.setProperty("--tx",(ny*-8)+"deg");});
    c.addEventListener("pointerleave",function(){c.style.setProperty("--ty","0deg");c.style.setProperty("--tx","0deg");});
  });
}

/* 6. Headlines appear letter by letter */
if(!reduce&&"IntersectionObserver" in window){
  var heads=[].slice.call(document.querySelectorAll("section .wrap > h2, .hero h1, .hero .line, .end h2"));
  heads.forEach(function(h){
    var i=0;
    (function walk(n){[].slice.call(n.childNodes).forEach(function(c){
      if(c.nodeType===3){var f=document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(function(w){ if(!w)return; if(/^\s+$/.test(w)){f.appendChild(document.createTextNode(w));return;}
          var word=document.createElement("span"); word.style.display="inline-block"; word.style.whiteSpace="nowrap";
          [].slice.call(w).forEach(function(ch){var s=document.createElement("span");s.className="sw";s.style.setProperty("--i",i++);s.textContent=ch;word.appendChild(s);});
          f.appendChild(word);});
        c.parentNode.replaceChild(f,c);
      } else if(c.nodeType===1&&c.tagName!=="BR") walk(c);
    });})(h);
  });
  var ho=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){en.target.classList.add("in-view");ho.unobserve(en.target);}})},{threshold:0.2});
  heads.forEach(function(h){ho.observe(h)});
}
})();
