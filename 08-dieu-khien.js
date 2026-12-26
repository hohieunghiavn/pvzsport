// Điều khiển cảm ứng và chuột
// ===== ĐIỀU KHIỂN CẢM ỨNG =====
c.addEventListener('pointerdown',e=>{e.preventDefault();
  au();
  if(scene==='intro')return; // Intro không được bỏ qua
  const r=c.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;
  for(const b of btns)if(inRect(x,y,b.x,b.y,b.w,b.h)){if(b.fn){sfxClick();b.fn();}return;}
  if(scene!=='play')return;
  if(paused)return;
  const BX=W-242;
  if(inRect(x,y,BX,14,54,68)){
    removeMode=!removeMode;
    if(removeMode){whistle();say('Rút thẻ đỏ: chạm cầu thủ để đuổi khỏi sân!');}
    else say('Đã cất thẻ đỏ');
    return;
  }
  if(inRect(x,y,BX+60,14,48,68)){muted=!muted;if(muted){victoryAudio.pause();}return;}
  if(inRect(x,y,BX+114,14,48,68)){start(lv,endless);return;}
  if(inRect(x,y,BX+168,14,62,68)){if(endless)saveEndless();paused=true;return;}
  if(isagi&&isagi.hp>0&&inRect(x,y,IH.x,IH.y,IH.w,IH.h)){if(inRect(x,y,IH.x+158,IH.y+6,IH.w-164,IH.h-12))activateAbsoluteAdaptation();return;}
  if(collect(x,y))return;
  if(y<TOP){const sw=slotW();vis().forEach((k,i)=>{if(inRect(x,y,10+i*sw,6,sw-4,88)){sel=k;removeMode=false;sfxClick();}});return;}
  plantAt(Math.floor((y-TOP)/CELL),Math.floor(x/CELL));
},{passive:false});

window.addEventListener('keydown',()=>{
  au();
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&scene==='play'){if(endless)saveEndless();paused=true;}
  if(AC&&AC.suspend)document.hidden?AC.suspend():AC.resume();
});
window.addEventListener('beforeunload',()=>{if(endless&&scene==='play')saveEndless();});

