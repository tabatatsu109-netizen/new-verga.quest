/* テスト共通ヘルパー(ver0.5) */
async function bootToMap(page, name){
  await page.waitForTimeout(2500);
  for(let i=0;i<5;i++){
    await page.click('#title-tap').catch(()=>{});
    await page.waitForTimeout(1300);
    if(await page.evaluate(()=>document.querySelector('#scr-story').classList.contains('active'))) break;
  }
  for(let i=0;i<5;i++){
    await page.click('#story-skipzone').catch(()=>{});
    await page.waitForTimeout(1300);
    if(await page.evaluate(()=>document.querySelector('#scr-name').classList.contains('active'))) break;
  }
  await page.fill('#name-input', name);
  for(let i=0;i<5;i++){
    await page.click('#name-startzone');
    await page.waitForTimeout(1500);
    if(await page.evaluate(()=>document.querySelector('#scr-map').classList.contains('active'))) break;
  }
  await page.waitForTimeout(2200);
}

/* 会話を送って、指定セレクタが表示されるまで待つ */
async function tapUntil(page, sel, max=8, wait=500){
  for(let i=0;i<max;i++){
    if(await page.evaluate(s=>{ const el=document.querySelector(s); return !!el && (el.classList.contains('show')||el.classList.contains('active')); }, sel)) return true;
    await page.click('#dlg-tap',{force:true}).catch(()=>{});
    await page.waitForTimeout(wait);
  }
  return page.evaluate(s=>{ const el=document.querySelector(s); return !!el && (el.classList.contains('show')||el.classList.contains('active')); }, sel);
}

/* たんけんミッションのカードを押して、ミッションパネルが開くまで進める */
async function openFieldMission(page){
  await page.click('.chal-card[data-chal="field"]');
  await page.waitForTimeout(600);
  await tapUntil(page, '#field-wrap', 6, 500);
  await page.waitForSelector('#field-wrap.show',{timeout:8000});
}

/* ミッション成功後: クリア会話 → 記憶 → チャレンジメニュー or エリア完了会話 まで進める */
async function finishFieldAfterSuccess(page){
  await page.waitForFunction(()=>!document.querySelector('#field-wrap').classList.contains('show'),{timeout:10000});
  await tapUntil(page, '#memory', 8, 500);
  await page.waitForSelector('#memory.show',{timeout:12000});
  await page.click('#memory-body'); // タイプ演出をスキップ
  await page.waitForTimeout(300);
  await page.click('#memory-btn');
  await page.waitForTimeout(900);
}

/* 色さがし(デモ写真)で たんけんミッションをクリア */
async function doFieldColorDemo(page){
  await openFieldMission(page);
  await page.click('#fm-demo'); await page.waitForTimeout(300);
  await page.click('#fm-check');
  await finishFieldAfterSuccess(page);
}

module.exports={ bootToMap, tapUntil, openFieldMission, finishFieldAfterSuccess, doFieldColorDemo };
