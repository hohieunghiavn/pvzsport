// Chế độ vô tận: cấu hình đợt, độ khó, chuyển đợt
// ===== CHẾ ĐỘ VÔ TẬN =====
// Hết một đợt thì đợt kế tiếp xuất hiện NGAY TRÊN tình hình đang chơi (cầu thủ, bóng vàng, hồi chiêu, Isagi, hộ vệ đều giữ nguyên). Đợt càng sau càng khó.
function waveCfg(w){const boss=w>=3&&w%3===0?Math.min(8,1+Math.floor(w/6)):0,ref=w>=3?Math.min(10,Math.floor(w*.8)):0,n0=Math.min(80,7+Math.floor(w*4)),rest=Math.max(0,n0-boss-ref);
  const cone=Math.round(rest*Math.min(.42,.07*w)),bucket=Math.round(rest*Math.max(0,Math.min(.48,.055*w-.01))),nor=Math.max(0,rest-cone-bucket);
  return{n:nor+cone+bucket+boss+ref,gap:Math.max(75,580-w*42),c:[nor,cone,bucket,boss,ref]};}   // số zombie tăng mạnh, sinh dày hơn, trọng tài & boss xuất hiện từ đợt 3
function curL(){return endless?waveCfg(wave):LV[lv]}
function waveMul(){return endless?{hp:Math.min(4,1+.09*(wave-1)),sp:Math.min(1.8,1+.025*(wave-1))}:{hp:1,sp:1}}   // zombie trâu hơn và nhanh hơn rõ rệt theo đợt
function nextWave(){sv.best=Math.max(sv.best||0,wave);save();wave++;spawned=0;killed=0;bigDone=false;zq=makeQueue(curL());spawnT=300;saveEndless();say('Đợt '+wave+' sắp tới! (Đã lưu)');whistle();}
function saveEndless(){
  if(!endless||scene!=='play')return;
  sv.endlessSave={
    wave,lv,gold,sel,frame,skyT,spawnT,spawned,killed,bigDone,
    cds:Object.assign({},cds),
    zq:zq.slice(),
    pl:pl.filter(p=>p.hp>0).map(p=>({k:p.k,row:p.row,col:p.col,hp:p.hp,t:p.t,anim:p.anim,hit:p.hit,pop:p.pop,fuse:p.fuse,gcd:p.gcd||0,gh:p.gh||0,ycT:p.ycT||0})),
    zs:zs.filter(z=>z.hp>0).map(z=>({row:z.row,x:z.x,hp:z.hp,max:z.max,type:z.type,sp:z.sp,bite:z.bite||0,slow:z.slow||0,hit:z.hit||0,ph:z.ph,stun:z.stun||0,eat:!!z.eat,chargeCd:z.chargeCd||0,chargeT:z.chargeT||0,whistleT:z.whistleT||0,kbT:z.kbT||0})),
    mowers:mowers.map(m=>({row:m.row,x:m.x,run:m.run,t:m.t})),
    balls:balls.map(b=>({x:b.x,y:b.y,ty:b.ty,t:b.t,life:b.life,fall:b.fall})),
    isagi:isagi&&!isagi.dying?{x:isagi.x,y:isagi.y,hp:isagi.hp,en:isagi.en,flow:isagi.flow,fon:isagi.fon,dir:isagi.dir,t:isagi.t,atkT:isagi.atkT,dsT:isagi.dsT,home:isagi.home,homing:!!isagi.homing,ycT:isagi.ycT||0}:null
  };
  save();
}
function clearEndless(){if(sv.endlessSave){delete sv.endlessSave;save();}}
function loadEndless(){
  const s=sv.endlessSave;if(!s||!(s.wave>=1))return false;
  lv=s.lv??5;endless=true;wave=s.wave;scene='play';
  gold=s.gold??150;sel=s.sel&&PL[s.sel]?s.sel:'str';removeMode=false;
  frame=s.frame||0;skyT=s.skyT||0;spawnT=s.spawnT??300;spawned=s.spawned||0;killed=s.killed||0;bigDone=!!s.bigDone;
  paused=false;shake=0;
  cds={};ORDER.forEach(k=>cds[k]=(s.cds&&s.cds[k])||0);
  zq=Array.isArray(s.zq)?s.zq.slice():makeQueue(curL());
  pl=(s.pl||[]).map(p=>Object.assign({},p));
  zs=(s.zs||[]).map(z=>Object.assign({},z));
  mowers=(s.mowers||newMowers()).map(m=>Object.assign({},m));
  balls=(s.balls||[]).map(b=>Object.assign({},b));
  shots=[];isaShots=[];isaFx=[];rbFx=[];endBalls=[];parts=[];txts=[];rings=[];
  isagi=s.isagi?Object.assign({},s.isagi,{tg:null,scanT:0,path:[],pathT:0,run:false,gc:null,vx:0,vy:0,atk:null,hit:0,dying:0}):null;
  say('Tiếp tục Vô tận - Đợt '+wave+'!');
  return true;
}

