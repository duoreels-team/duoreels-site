/* Duoreels landing · small motion. Respects reduced motion. */
(function(){
var reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;

/* 0. Tiny sound effects (Web Audio, no files). Only after the visitor touches something; can be muted. */
var AC=null, muted=false; try{muted=localStorage.getItem("dr-mute")==="1"}catch(e){}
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
function lab(){pill.textContent=muted?"Sound off":"Sound on"; pill.setAttribute("aria-pressed",String(!muted));}
lab(); pill.addEventListener("click",function(){muted=!muted; try{localStorage.setItem("dr-mute",muted?"1":"0")}catch(e){} lab(); if(!muted)SFX.ding();});
document.body.appendChild(pill);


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
var els=document.querySelectorAll("section .wrap > h2, section .wrap > .kick, .panel, .dlc, .bar, .tl, .flow > *");
els.forEach(function(e){e.classList.add("rv")});
function count(el){
  var b=el.querySelectorAll(".bar b"); b.forEach(function(x){
    var to=parseInt(x.textContent,10); if(isNaN(to)||reduce)return; var t0=null;
    function step(ts){t0=t0||ts; var p=Math.min(1,(ts-t0)/700); var v=Math.round(to*(1-Math.pow(1-p,3))); if(touched&&v!==x._v&&v%5===0)SFX.tick(); x._v=v; x.textContent=v+"%"; if(p<1)requestAnimationFrame(step); else if(touched&&to===50)SFX.ding();}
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
