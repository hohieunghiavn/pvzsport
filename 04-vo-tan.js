// Chế độ vô tận: cấu hình đợt, độ khó, chuyển đợt
// ===== CHẾ ĐỘ VÔ TẬN =====
// Hết một đợt thì đợt kế tiếp xuất hiện NGAY TRÊN tình hình đang chơi (cầu thủ, bóng vàng, hồi chiêu, Isagi, hộ vệ đều giữ nguyên). Đợt càng sau càng khó.
function waveCfg(w){const boss=w%5===0?Math.min(6,1+Math.floor(w/10)):0,n0=Math.min(60,5+Math.floor(w*3)),rest=n0-boss;
  const cone=Math.round(rest*Math.min(.4,.06*w)),bucket=Math.round(rest*Math.max(0,Math.min(.45,.045*w-.02))),nor=Math.max(0,rest-cone-bucket);
  return{n:nor+cone+bucket+boss,gap:Math.max(110,640-w*38),c:[nor,cone,bucket,boss]};}   // số zombie tăng, sinh dày hơn, nón/xô nhiều hơn, boss mỗi 5 đợt
function curL(){return endless?waveCfg(wave):LV[lv]}
function waveMul(){return endless?{hp:Math.min(3,1+.06*(wave-1)),sp:Math.min(1.6,1+.015*(wave-1))}:{hp:1,sp:1}}   // zombie trâu hơn và nhanh hơn theo đợt
function nextWave(){sv.best=Math.max(sv.best||0,wave);save();wave++;spawned=0;killed=0;bigDone=false;zq=makeQueue(curL());spawnT=300;say('Đợt '+wave+' sắp tới!');whistle();}

