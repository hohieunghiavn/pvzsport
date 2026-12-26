// ===== ENDOU MAMORU =====
// Thần Tay: bắt zombie đứng trong 2 ô phía trước Endou (cùng hàng). Đẩy lùi 2 ô, choáng 3 giây. Boss chỉ đẩy lùi 1 ô, không choáng.
// Hồi máu thụ động: mỗi 5 giây hồi 5% máu tối đa cho cầu thủ (và Isagi) trong vùng 2 ô phía trước, 3 hàng (hàng của Endou và hai hàng kề).
const END={reach:2,push:2,stun:150,cd:840,gh:72,healT:300,heal:.04,ballL:60};   // gh: thời gian Thần Tay (frame), 72 = mỗi khung ~0,15 giây cho dễ nhìn
let endBalls=[];   // bóng bật ngược sau Thần Tay (chỉ hiệu ứng, không gây sát thương)
function updateEndou(){
  for(let i=endBalls.length-1;i>=0;i--){const b=endBalls[i],z=b.z;b.t++;const k=Math.min(1,b.t/b.l),tx=z.hp>0?z.x:b.x;b.x=b.x0+(tx-b.x0)*(1-(1-k)*(1-k));
    if(b.t>=b.l){endBalls.splice(i,1);
      if(z.hp>0){const boss=z.type==='boss';z.x=Math.min(W+20,z.x+(boss?1:END.push)*CELL);if(!boss){z.stun=z.type==='ref'?180:END.stun;z.kbT=24;z.chargeT=0;z.whistleT=0;}z.hit=6;burst(z.x,TOP+b.row*CELL+50,'#ffd23d',14);sfxHit(false);}}}
  for(const p of pl){if(p.k!=='end'||p.hp<=0)continue;
    if(p.gcd===undefined)p.gcd=0;   // hồi chiêu Thần Tay (frame)
    if(p.gh>0)p.gh--;
    // bóng xuất hiện khi động tác tới khung thứ 5 của hàng 2 (chỉ số 4: tay đưa về phía trước)
    if(p.pendZ&&p.gh>0&&Math.floor((END.gh-p.gh)/(END.gh/8))>=4){const z=p.pendZ;p.pendZ=null;if(z.hp>0)endBalls.push({x0:p.col*CELL+70,z:z,row:p.row,t:0,l:END.ballL,x:p.col*CELL+70});}
    if(p.gcd>0)p.gcd--;
    if(p.gcd===0){
      let best=null;
      for(const z of zs){if(z.hp<=0||z.row!==p.row||z.stun>0)continue;
        const c=Math.floor((z.x-20)/CELL);if(c>=p.col+1&&c<=p.col+END.reach&&(!best||z.x<best.x))best=z;}
      // động tác chạy trước; hết động tác mới bắn bóng, bóng chạm mới đẩy/choáng
      if(best){p.pendZ=best;p.gcd=END.cd;p.gh=END.gh;}
    }
    if(p.t%END.healT===0){
      const inArea=(r,c)=>r>=p.row-1&&r<=p.row+1&&c>=p.col+1&&c<=p.col+END.reach;
      for(const q of pl){if(q.k==='end'||q.hp<=0)continue;
        if(inArea(q.row,q.col)){const m=PL[q.k].hp;q.hp=Math.min(m,q.hp+m*END.heal);}}
      if(isagi&&!isagi.dying&&inArea(isaRow(),isaCol())){isagi.hp=Math.min(ISAGI.maxHp,isagi.hp+ISAGI.maxHp*END.heal);}
    }
  }
}
// Vòng cập nhật logic: sinh zombie, va chạm, thắng/thua
// ===== CẬP NHẬT LOGIC =====
function updateIntro(){
  introT++;
  if(introT>=INTRO_FRAMES){scene='menu';frame=0;}
}

// Đội trưởng: cầu thủ ở 4 ô kề bên bắn nhanh hơn 25%, và cứ 6 giây sút 1 quả xuyên cả hàng (3 sát thương mỗi zombie)
function capNear(p){return pl.some(q=>q.k==='cap'&&q.hp>0&&Math.abs(q.row-p.row)+Math.abs(q.col-p.col)===1)}
function update(){
  if(scene==='intro'){updateIntro();return;}
  if(scene==='album'){albT++;return;}
  if(scene!=='play'||paused)return;
  frame++;if(noticeT>0)noticeT--;if(shake>0)shake--;
  for(const k in cds)if(cds[k]>0&&--cds[k]===0&&PL[k].unlock<=lv)sfxReady();
  if(++skyT>=600){skyT=0;mkBall(70+rnd()*(W-140),105,160+rnd()*350);}
  for(let i=balls.length-1;i>=0;i--){const b=balls[i];b.t++;
    if(b.fall){b.y+=1.4;if(b.y>=b.ty){b.y=b.ty;b.fall=false;}}else if(--b.life<=0)balls.splice(i,1);}
  for(const p of pl){p.t++;if(p.anim>0)p.anim--;if(p.hit>0)p.hit--;if(p.ycT>0)p.ycT--;p.pop+=(1-p.pop)*.25;
    const r=PL[p.k].role,dm=p.ycT>0?.7:1;
    if(r==='make'&&p.t%480===0){mkBall(p.col*CELL+50,TOP+p.row*CELL+30,TOP+p.row*CELL+75);p.anim=MAKE_ANIM;}
    if((r==='shoot'||r==='ice')&&p.t>=(capNear(p)?56:72)&&zs.some(z=>z.row===p.row&&z.x>p.col*CELL)){
      p.t=0;p.anim=14;shots.push({row:p.row,x:p.col*CELL+80,ice:r==='ice',a:0,v:Math.floor(rnd()*2),dmg:2*dm});sfxKick(r==='ice');}
    if(r==='cap'&&p.t>=270&&zs.some(z=>z.row===p.row&&z.x>p.col*CELL)){p.t=0;p.anim=14;shots.push({row:p.row,x:p.col*CELL+80,pierce:true,hit:new Set(),a:0,dmg:4*dm});sfxPierce();}
    if(r==='bomb'){if(p.t>=BOMB_IDLE+BOMB_ACT-6)p.hit=2;if(p.t>=BOMB_IDLE+BOMB_ACT)boom(p);}}
  if(pl.some(p=>p.hp<=0&&PL[p.k].role!=='bomb'))sfxPlantDie();pl=pl.filter(p=>p.hp>0);
  for(let i=shots.length-1;i>=0;i--){const s=shots[i];
    if(s.pierce){s.x+=9;s.a+=1;for(const z of zs)if(z.row===s.row&&!s.hit.has(z)&&Math.abs(z.x-s.x)<45){z.hp-=(s.dmg||4);z.hit=6;s.hit.add(z);burst(z.x,TOP+z.row*CELL+50,'#ffb347',6);sfxPierceHit();}
      if(s.x>W+140)shots.splice(i,1);continue;}
    s.x+=6;s.a+=.3;
    const z=zs.find(z=>z.row===s.row&&Math.abs(z.x-s.x)<28);
    if(z){z.hp-=(s.dmg||2);z.hit=6;if(s.ice)z.slow=240;else rbFx.push({x:s.x,y:TOP+s.row*CELL+50,t:0,v:s.v||0});burst(s.x,TOP+s.row*CELL+50,s.ice?'#9fdcff':'#fff',4);sfxHit(s.ice);shots.splice(i,1);}
    else if(s.x>W)shots.splice(i,1);}
  for(let i=rbFx.length-1;i>=0;i--)if(++rbFx[i].t>=16)rbFx.splice(i,1);
  updateIsagi();
  updateEndou();
  for(let i=zs.length-1;i>=0;i--){const z=zs[i];if(z.hit>0)z.hit--;if(z.slow>0)z.slow--;if(z.kbT>0)z.kbT--;
    const col=Math.floor((z.x-20)/CELL),p=getPl(z.row,col),isRef=z.type==='ref',sl=z.slow>0?.5:1;
    if(z.stun>0){z.stun--;z.eat=false;z.bite=0;}   // zombie/trọng tài đang choáng: không đi, không cắn
    else if(isRef&&z.whistleT>0){z.whistleT--;z.eat=false;z.bite=0;if(z.whistleT===0)z.chargeT=90;}   // thổi còi trước khi lao
    else if(isRef&&z.chargeT>0){z.chargeT--;z.x-=(CELL/90)*sl;z.eat=false;z.bite=0;if(z.chargeT===0)z.chargeCd=600;}   // lao tới 1 ô trong 1,5s, bỏ qua cắn
    else{
      if(isRef&&--z.chargeCd<=0){z.whistleT=24;z.eat=false;z.bite=0;sfxRefWhistle();}
      else if(p&&z.x<=col*CELL+CELL-15){z.eat=true;if(++z.bite>=48){z.bite=0;
        if(isRef){const px=p.col*CELL+50,py=TOP+p.row*CELL+50;
          if(rnd()<0.1){p.hp=0;burst(px,py,'#e52521',16);txts.push({x:px,y:py-16,l:55,s:'THẺ ĐỎ!'});sfxRefWhistle();}
          else{p.hp-=30;p.hit=8;if(!(p.ycT>0))txts.push({x:px,y:py-16,l:45,s:'THẺ VÀNG!'});p.ycT=300;sfxBite();}}
        else{p.hp-=(z.type==='boss'?Math.round(PL[p.k].hp*(p.k==='gk'?.15:.2)):20);p.hit=8;sfxBite();}}}
      else if(isaTouch(z)){z.eat=true;if(++z.bite>=48){z.bite=0;
        if(isRef){
          if(rnd()<0.1){burst(isagi.x,isagi.y,'#e52521',16);txts.push({x:isagi.x,y:isagi.y-20,l:55,s:'THẺ ĐỎ!'});damageIsagi(isagi.hp);sfxRefWhistle();}
          else{if(!(isagi.ycT>0))txts.push({x:isagi.x,y:isagi.y-20,l:45,s:'THẺ VÀNG!'});isagi.ycT=300;damageIsagi(30);sfxBite();}}
        else{damageIsagi(z.type==='boss'?Math.round(ISAGI.maxHp*.2):20);sfxBite();}}}
      else{z.x-=z.sp*sl;z.bite=0;z.eat=false;}
    }
    if(z.hp<=0){burst(z.x,TOP+z.row*CELL+50,'#7cba5a',12);killed++;zs.splice(i,1);sfxZDie(z.type==='boss');continue;}
    if(z.x<40){const m=mowers.find(m=>m.row===z.row);
      if(m&&!m.run){m.run=true;m.t=0;whistle();sfxRun();say('Hộ vệ lao ra!');}
      else if(!m&&z.x<-10)lose();}}
  for(let i=mowers.length-1;i>=0;i--){const m=mowers[i];m.t++;if(!m.run)continue;m.x+=9;
    for(const z of zs)if(z.row===m.row&&z.hp>0&&Math.abs(z.x-m.x)<55){if(z.type==='boss'){m.hit=m.hit||new Set();if(!m.hit.has(z)){m.hit.add(z);z.hp-=150;z.hit=6;}}else z.hp=0;burst(z.x,TOP+z.row*CELL+50,'#fff',10);sfxVut();}
    if(m.x>W+80)mowers.splice(i,1);}
  const L=curL();
  if(spawned<L.n){if(--spawnT<=0){let cnt=1;
      if(!bigDone&&spawned>=Math.floor(L.n*.7)){bigDone=true;cnt=3;say('Đợt zombie lớn!');sfxBigWave();}
      for(let j=0;j<cnt&&spawned<L.n;j++)spawnZ(L);spawnT=L.gap*(.8+rnd()*.4);}}
  else if(zs.length===0&&scene==='play'){if(endless)nextWave();else win();}
  for(let i=parts.length-1;i>=0;i--){const q=parts[i];q.x+=q.vx;q.y+=q.vy;q.vy+=.2;if(--q.l<=0)parts.splice(i,1);}
  for(let i=txts.length-1;i>=0;i--){const q=txts[i];q.y-=.8;if(--q.l<=0)txts.splice(i,1);}
  for(let i=rings.length-1;i>=0;i--){const q=rings[i];q.r+=7;if(--q.l<=0)rings.splice(i,1);}
}

