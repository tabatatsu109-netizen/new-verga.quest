/* ver0.5: たんけんミッション4種・ヴェルガの記憶・かくれ精霊・ひかりのことば・光の加護・保存復元 */
const { chromium } = require('playwright');
const path = require('path');
const H = require('./helpers');
const results=[];
const ok=n=>{results.push(['PASS',n]);console.log('PASS',n);};
const ng=(n,d)=>{results.push(['FAIL',n]);console.log('FAIL',n,d||'');};
const expect=(c,n,d)=>c?ok(n):ng(n,d);

async function unlockArea(page,pin){
  await page.click(`[data-pin="${pin}"]`);
  await page.waitForTimeout(1200);
  for(let i=0;i<4;i++){ await page.click('.keypad .key:nth-child(10)'); await page.waitForTimeout(120); }
  await page.waitForTimeout(3200);
}

(async()=>{
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const page = await (await browser.newContext({viewport:{width:900,height:500}})).newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('file://'+path.resolve(__dirname,'..','index.html'));
  await H.bootToMap(page,'v05');

  // ---- 色判定ユニット ----
  const cls = await page.evaluate(()=>[
    window.__DBG.classifyPixel(220,40,40), window.__DBG.classifyPixel(250,250,248),
    window.__DBG.classifyPixel(60,160,60), window.__DBG.classifyPixel(240,210,40),
    window.__DBG.classifyPixel(20,20,20), window.__DBG.classifyPixel(140,140,140),
  ]);
  expect(cls.join()==='aka,shiro,midori,kiiro,kuro,hai', 'classifyPixel buckets', cls.join());

  // ---- 森: 色さがし(失敗→成功) ----
  await unlockArea(page,3);
  for(let i=0;i<8;i++){ await page.click('#dlg-tap',{force:true}).catch(()=>{}); await page.waitForTimeout(700); }
  await page.waitForSelector('#get-btn.show',{timeout:15000});
  await page.click('#get-btn');
  await page.waitForTimeout(1500);
  await H.tapUntil(page,'#chal-wrap',6,600);
  await page.waitForSelector('#chal-wrap.show',{timeout:10000});
  expect(await page.evaluate(()=>document.querySelectorAll('.chal-card').length===4), '4 challenge cards');
  await H.openFieldMission(page);
  expect(await page.evaluate(()=>window.__DBG.fm.cfg.type==='color'), 'forest field mission is color type');
  // 緑一色のダミー写真 → 失敗
  await page.evaluate(()=>{
    const cv=document.createElement('canvas');cv.width=80;cv.height=60;const g=cv.getContext('2d');g.fillStyle='#3a6b2e';g.fillRect(0,0,80,60);
    const rd=new DataTransfer();
    // fieldSetPhoto はDBG非公開なので、プレビュー経由と同じ関数を直接呼ぶ
    window.__DBG.fm.photo=cv.toDataURL();
    document.querySelector('#fm-check').disabled=false;
  });
  await page.click('#fm-check');
  await page.waitForTimeout(900);
  const failTxt=await page.evaluate(()=>document.querySelector('#fm-result').textContent);
  expect(/しか うつってない/.test(failTxt) && await page.evaluate(()=>document.querySelector('#field-wrap').classList.contains('show')), 'green photo rejected for red hunt', failTxt.slice(0,40));
  // ヒント2段階
  await page.click('#fm-hint'); await page.waitForTimeout(150);
  expect(/テント/.test(await page.evaluate(()=>document.querySelector('#fm-result').textContent)), 'hint stage 1 shows site hint');
  // デモ写真 → 成功
  await page.click('#fm-demo'); await page.waitForTimeout(300);
  await page.click('#fm-check');
  await page.waitForTimeout(900);
  const okTxt=await page.evaluate(()=>document.querySelector('#fm-result').textContent);
  expect(/みつかった/.test(okTxt), 'red demo photo accepted', okTxt.slice(0,40));
  const dropsBefore=await page.evaluate(()=>window.__DBG.state.drops);
  await H.finishFieldAfterSuccess(page);
  expect(await page.evaluate(d=>window.__DBG.state.drops===d+1, dropsBefore), 'field clear +1 drop');
  expect(await page.evaluate(()=>window.__DBG.state.memories.forest===true && window.__DBG.memoryCount()===1), 'memory 1 stored');
  expect(await page.evaluate(()=>window.__DBG.state.areas.forest.chal.field===true), 'forest field flag set');
  await H.tapUntil(page,'#chal-wrap',6,500);
  await page.waitForSelector('#chal-wrap.show',{timeout:8000});
  await page.click('#chal-close'); await page.waitForTimeout(300);
  await page.click('#forest-back'); await page.waitForTimeout(1500);

  // ---- イベント広場: 1しゅう(はやすぎ→成功) ----
  await page.evaluate(()=>window.__DBG.fieldFast(true));
  await unlockArea(page,9);
  await H.tapUntil(page,'#chal-wrap',6,600);
  await page.waitForSelector('#chal-wrap.show',{timeout:10000});
  await H.openFieldMission(page);
  expect(await page.evaluate(()=>window.__DBG.fm.cfg.type==='move'), 'event field mission is move type');
  await page.click('#fm-start'); await page.waitForTimeout(80);
  await page.click('#fm-goal'); await page.waitForTimeout(200);
  expect(/はやすぎ/.test(await page.evaluate(()=>document.querySelector('#fm-result').textContent)), 'too-fast goal rejected');
  await page.waitForTimeout(600);
  await page.click('#fm-goal');
  await page.waitForTimeout(500);
  expect(/タイム/.test(await page.evaluate(()=>document.querySelector('#fm-result').textContent)), 'goal accepted with time');
  await H.finishFieldAfterSuccess(page);
  expect(await page.evaluate(()=>window.__DBG.state.memories.event===true), 'memory 3 stored');
  await H.tapUntil(page,'#chal-wrap',6,500);
  await page.click('#chal-close'); await page.waitForTimeout(300);
  await page.click('#forest-back'); await page.waitForTimeout(1500);

  // ---- グランピング: かぞえる(まちがい→ヒント→正解) ----
  await unlockArea(page,10);
  await H.tapUntil(page,'#chal-wrap',6,600);
  await page.waitForSelector('#chal-wrap.show',{timeout:10000});
  await H.openFieldMission(page);
  expect(await page.evaluate(()=>window.__DBG.fm.cfg.type==='count'), 'glamping field mission is count type');
  const ans=await page.evaluate(()=>window.__DBG.fm.cfg.answer);
  await page.click('#fm-plus');
  await page.click('#fm-answer'); await page.waitForTimeout(300);
  expect(/多い/.test(await page.evaluate(()=>document.querySelector('#fm-result').textContent)), 'wrong count gives direction hint');
  for(let i=1;i<ans;i++) await page.click('#fm-plus');
  await page.click('#fm-answer'); await page.waitForTimeout(400);
  expect(/せいかい/.test(await page.evaluate(()=>document.querySelector('#fm-result').textContent)), 'correct count accepted');
  await H.finishFieldAfterSuccess(page);
  expect(await page.evaluate(()=>window.__DBG.memoryCount()===3), 'memory count 3');
  await H.tapUntil(page,'#chal-wrap',6,500);
  await page.click('#chal-close'); await page.waitForTimeout(300);
  await page.click('#forest-back'); await page.waitForTimeout(1500);

  // ---- 生命の樹モーダル: 記憶の表示と再生 ----
  await page.evaluate(()=>{ window.__DBG.state.enc.pending=null; document.querySelector('#enc-pop').classList.remove('show'); });
  await page.evaluate(()=>document.querySelector('.menu-hot[data-menu="tree"]').click());
  await page.waitForTimeout(400);
  const treeTxt=await page.evaluate(()=>document.querySelector('#modal').textContent);
  expect(/記憶（3 \/ 4）/.test(treeTxt), 'tree modal shows memory 3/4', treeTxt.slice(-80));
  expect(await page.evaluate(()=>document.querySelectorAll('.mem-cell.got').length===3), '3 memory cells lit');
  await page.evaluate(()=>window.replayMemory('forest'));
  await page.waitForTimeout(400);
  expect(await page.evaluate(()=>document.querySelector('#memory').classList.contains('show') && /ひかりの朝/.test(document.querySelector('#memory-title').textContent)), 'memory replay opens');
  await page.click('#memory-body'); await page.waitForTimeout(200);
  await page.click('#memory-btn'); await page.waitForTimeout(400);
  await page.evaluate(()=>window.closeModal());

  // ---- かくれ精霊: 出現→つかまえる ----
  const spBefore=await page.evaluate(()=>window.__DBG.state.spirits.length);
  expect(await page.evaluate(()=>window.__DBG.queueEncounter('mizu')===true), 'encounter queued');
  await page.evaluate(()=>window.__DBG.enterMap());
  await page.waitForTimeout(2600);
  expect(await page.evaluate(()=>document.querySelector('#enc-pop').classList.contains('show') && document.querySelector('#hud-radar').classList.contains('on')), 'silhouette + radar appear on map');
  await page.click('#enc-pop',{force:true});
  await page.waitForTimeout(400);
  expect(await page.evaluate(()=>document.querySelector('#enc-wrap').classList.contains('show')), 'encounter minigame opens');
  for(let i=0;i<3;i++){ await page.evaluate(()=>window.__DBG.encHit()); await page.waitForTimeout(150); }
  await page.waitForSelector('#get-btn.show',{timeout:15000});
  await page.click('#get-btn');
  await page.waitForTimeout(2000);
  const encSt=await page.evaluate(()=>({n:window.__DBG.state.spirits.length, c:window.__DBG.state.enc.caught, p:window.__DBG.state.enc.pending, map:document.querySelector('#scr-map').classList.contains('active')}));
  expect(encSt.n===spBefore+1 && encSt.c===1 && encSt.p===null && encSt.map, 'caught spirit joins, back to map', JSON.stringify(encSt));

  // ---- かくれ精霊: にげられる(タイムアップ) ----
  expect(await page.evaluate(()=>window.__DBG.queueEncounter('hana')===true), 'second encounter queued');
  await page.evaluate(()=>window.__DBG.startEncounter(window.__DBG.state.enc.pending,{limit:600}));
  await page.waitForTimeout(2600);
  const esc=await page.evaluate(()=>({e:window.__DBG.state.enc.escaped, p:!!window.__DBG.state.enc.pending, cd:window.__DBG.state.enc.cooldownUntil>Date.now(), shown:document.querySelector('#enc-wrap').classList.contains('show')}));
  expect(esc.e===1 && esc.p && esc.cd && !esc.shown, 'escaped: pending kept with cooldown', JSON.stringify(esc));
  await page.evaluate(()=>{ window.__DBG.state.enc.pending=null; document.querySelector('#enc-pop').classList.remove('show'); document.querySelector('#hud-radar').classList.remove('on'); });

  // ---- 陽だまり広場: なかよしタップ ----
  let friendTried=false;
  for(let v=0;v<6 && !friendTried;v++){
    await page.evaluate(()=>window.__DBG.openSpot('hidamari'));
    await page.waitForTimeout(300);
    const has=await page.evaluate(()=>/おいかける/.test(document.querySelector('#modal').textContent));
    if(has){
      friendTried=true;
      const before=await page.evaluate(()=>window.__DBG.state.spirits.length);
      await page.evaluate(()=>{ [...document.querySelectorAll('#modal .fbtn')].find(b=>/おいかける/.test(b.textContent)).click(); });
      await page.waitForTimeout(400);
      expect(await page.evaluate(()=>document.querySelector('#enc-wrap').classList.contains('show') && /なかよし/.test(document.querySelector('#enc-title').textContent)), 'hidamari friend minigame opens');
      for(let i=0;i<5;i++){ await page.evaluate(()=>window.__DBG.encHit()); await page.waitForTimeout(120); }
      await page.waitForSelector('#get-btn.show',{timeout:15000});
      await page.click('#get-btn');
      await page.waitForTimeout(2000);
      expect(await page.evaluate(b=>window.__DBG.state.spirits.length===b+1 && window.__DBG.state.spots.hidamariFriends===1, before), 'hidamari friend joined + counter');
    }else{
      await page.evaluate(()=>window.closeModal());
    }
  }
  expect(friendTried, 'hidamari offered friend minigame within 6 visits');

  // ---- バトル: 光の加護 + ひかりのことば ----
  await page.evaluate(()=>window.__DBG.startBattle());
  await page.waitForTimeout(4500);
  const b0=await page.evaluate(()=>({pmax:window.__DBG.battle.pmax, def:window.__DBG.state.spirits.reduce((s,k)=>s+0,0), bless:window.__DBG.blessCount(), mul:window.__DBG.battle.bossMul, bmax:window.__DBG.battle.bmax, light:document.querySelector('#cmd-light').style.display!=='none', txt:document.querySelector('#cmd-light').textContent}));
  expect(b0.bless===0 && b0.mul===1, 'no area fully cleared → no blessing yet', JSON.stringify(b0));
  expect(b0.light && /×3/.test(b0.txt), 'light command shows ×3 memories', b0.txt);
  await page.click('#cmd-light'); await page.waitForTimeout(300);
  expect(await page.evaluate(()=>document.querySelectorAll('#light-menu .light-opt').length===3), 'three light words offered');
  await page.click('#light-menu .light-opt:nth-child(2)');
  await page.waitForTimeout(2200);
  const b1=await page.evaluate(()=>({bhp:window.__DBG.battle.bhp, bmax:window.__DBG.battle.bmax, used:window.__DBG.battle.lightUsed, word:window.__DBG.battle.lightWord, dis:document.querySelector('#cmd-light').disabled}));
  expect(b1.used && b1.dis && b1.word==='ありがとう' && Math.abs((b1.bmax-b1.bhp)-Math.round(b1.bmax*0.45))<=1, 'light word removes 45% (3 memories) and is one-shot', JSON.stringify(b1));
  // 勝利メッセージに ことばが入る
  await page.waitForTimeout(3000);
  await page.evaluate(()=>window.__DBG.setBoss(1));
  await page.click('#cmd-atk');
  await page.waitForSelector('#battle-result.show',{timeout:15000});
  expect(/ありがとう/.test(await page.evaluate(()=>document.querySelector('#br-msg').textContent)), 'win message mentions the light word');
  await page.click('#br-next');
  await page.waitForSelector('#boss-reveal.show',{timeout:8000});
  await page.click('#boss-reveal-btn');
  await page.waitForSelector('#ending.show',{timeout:20000});
  const endTxt=await page.evaluate(()=>document.querySelector('#ending-stats').textContent);
  expect(/記憶 3 \/ 4/.test(endTxt) && /かくれ精霊 1体/.test(endTxt), 'ending shows memories + hidden spirits', endTxt.replace(/\s+/g,' ').slice(0,120));
  await page.click('#ending-btn');
  await page.waitForTimeout(600);

  // ---- 保存/復元 ----
  await page.reload(); await page.waitForTimeout(2500);
  await page.click('#title-continue'); await page.waitForTimeout(2800);
  const r=await page.evaluate(()=>({m:window.__DBG.memoryCount(), c:window.__DBG.state.enc.caught, f:window.__DBG.state.spots.hidamariFriends, fld:window.__DBG.state.areas.forest.chal.field, ev:window.__DBG.state.areas.event.chal.field}));
  expect(r.m===3 && r.c===1 && r.f===1 && r.fld && r.ev, 'v0.5 state restored after reload', JSON.stringify(r));

  // ---- 旧セーブ(fieldなし)の移行 ----
  await page.evaluate(()=>{
    const s=JSON.parse(localStorage.getItem('vergaquest_save_v3'));
    delete s.memories; delete s.enc; delete s.areas.forest.chal.field; delete s.spots.hidamariFriends;
    localStorage.setItem('vergaquest_save_v3',JSON.stringify(s));
  });
  await page.reload(); await page.waitForTimeout(2500);
  await page.click('#title-continue'); await page.waitForTimeout(2800);
  const mig=await page.evaluate(()=>({m:window.__DBG.memoryCount(), p:window.__DBG.state.enc.pending, f:window.__DBG.state.areas.forest.chal.field, hf:window.__DBG.state.spots.hidamariFriends}));
  expect(mig.m===0 && mig.p===null && mig.f===false && mig.hf===0, 'old save migrates with defaults', JSON.stringify(mig));

  expect(errors.length===0,'no JS errors',errors.slice(0,3).join('|'));
  await browser.close();
  const fails=results.filter(r=>r[0]==='FAIL');
  console.log(`\n==== ${results.length-fails.length}/${results.length} passed ====`);
  process.exit(fails.length?1:0);
})().catch(e=>{console.error('CRASH',e);process.exit(2);});
