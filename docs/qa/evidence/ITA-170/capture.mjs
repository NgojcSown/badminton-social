import { chromium } from "@playwright/test";
const B="http://127.0.0.1:3200", COURT="b00c0000-0000-4000-8000-000000000001", OUT="../../docs/qa/evidence/ITA-170";
const day=new Date(Date.now()+7*3600e3+13*864e5).toISOString().slice(0,10);
const browser=await chromium.launch(); const res={};
for (const w of [375,1280]) {
  const ctx=await browser.newContext({locale:"vi-VN",viewport:{width:w,height:812}}); const p=await ctx.newPage();
  await p.goto(B+"/sign-in"); await p.fill('input[type=email]',"player2@test.local"); await p.fill('input[type=password]',"Password123!");
  await p.click('button[type=submit]'); await p.waitForURL(u=>!u.pathname.startsWith("/sign-in"));
  await p.goto(B+"/courts/"+COURT); await p.waitForSelector('[data-testid=booking-bar]');
  const blur=()=>p.evaluate(()=>[...document.querySelectorAll("body *")].filter(el=>{const s=getComputedStyle(el);const f=s.backdropFilter;return f&&f!=="none"&&el.offsetParent!==null}).map(el=>el.getAttribute("data-testid")||el.tagName.toLowerCase()+"."+(el.className+"").split(" ")[0]));
  res[`${w}-idle`]=await blur(); await p.screenshot({path:`${OUT}/court-vi-${w}-idle.png`});
  await p.fill('[data-testid=booking-date]',day); await p.waitForTimeout(800);
  await p.locator('[data-testid=slot][data-state=free]').first().click(); await p.waitForSelector('[data-testid=booking-summary]');
  await p.waitForTimeout(300);
  res[`${w}-selected`]=await blur(); res[`${w}-barVisible`]=await p.locator('[data-testid=booking-bar]').isVisible();
  await p.screenshot({path:`${OUT}/booking-view-vi-${w}-selected.png`});
  await ctx.close();
}
console.log(JSON.stringify(res,null,1)); await browser.close();
