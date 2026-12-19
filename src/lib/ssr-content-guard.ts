/**
 * JS fayli yuklanmay qolsa server chizgan sahifa O'CHIB KETMASIN.
 *
 * ⚠️ MUAMMO (19-dekabr, 2026, Search Console'da topildi va jonli takrorlandi):
 * Google sahifani render qilganda JS fayllarning bir qismini olmaydi ("Other
 * error" — festa'da 27 dan 12 tasi). Asosiy ish vaqti yuklanib, BIRORTA
 * komponent fayli (masalan `startups/[id]/error-*.js`) kelmasa, Next ilovani
 * standart `GlobalError` bilan almashtiradi: `<html id="__next_error__">`,
 * bo'sh `<head>` (title, canonical, hreflang YO'Q) va yagona matn
 * "Application error: a client-side exception has occurred". Google aynan shu
 * bo'sh nusxani indeksga oldi (festa, tenghisobot) — server HTML'i esa to'liq
 * va to'g'ri edi.
 *
 * YECHIM — React'ning o'sha XATO KOMMITI TESKARI QAYTARILADI. U `<html>`
 * atributlarini, `<head>` va `<body>` ning bolalarini olib tashlaydi —
 * MutationObserver yozuvlarida olib tashlangan tugunlar (butun daraxti bilan)
 * va eski atribut qiymatlari saqlanadi. Fatal ekran paydo bo'lgan partiyadagi
 * yozuvlar oxiridan boshiga qarab bekor qilinadi (qo'shilgani olinadi,
 * olingani o'z joyiga qaytadi), pastda "Qayta yuklash" kapsulasi chiqadi.
 * Natija: qidiruv tizimi ham, odam ham to'liq matnni ko'radi; sahifa faqat
 * interaktiv emas.
 *
 * Nega nusxa (innerHTML) EMAS: nusxa `DOMContentLoaded` ni kutardi, oqim bilan
 * kelayotgan sahifada esa JS undan OLDIN yiqiladi (lokal o'lchov: birinchi
 * bayt 0.04 s, oxirgisi 3.8 s) — nusxa bo'lmay qolardi. Qaytarilgan tugunlar
 * esa parser'ning o'zi yozayotgan elementlar: oqimning qolgan qismi ham
 * ularga tushadi. Muvaffaqiyatli yuklanishda narxi — faqat `<head>`/`<body>`
 * ning BEVOSITA bolalari va `<html>` atributlari kuzatuvi.
 *
 * - Hech qanday JS faylga bog'liq EMAS (inline, tarmoq so'rovi yo'q) — aks
 *   holda himoyaning o'zi yuklanmay qolishi mumkin edi. Shuning uchun
 *   `app/global-error.tsx` YOZILMAYDI: u ham alohida JS fayl va xuddi shu
 *   holatda yiqiladi. Qo'shilsa bu himoya ishlamay qoladi (u o'z ekranini
 *   chizadi, standart belgi yo'qoladi).
 * - Faqat STANDART fatal ekranda ishlaydi (id + matn). Next 404 sahifasini
 *   ham `__next_error__` qobig'ida beradi — bu SERVER HTML'ining o'zi, skript
 *   uni ko'rib darhol chiqib ketadi.
 * - Xato klient NAVIGATSIYASIDAN keyin bo'lsa (manzil o'zgargan) eski sahifa
 *   tiklanmaydi — yangi manzil to'liq qayta yuklanadi va server uni chizadi
 *   (qayta yuklangan sahifada manzil bir xil — tsikl bo'lmaydi).
 * - Qaytarilgan `<script>` lar QAYTA BAJARILMAYDI (allaqachon bajarilgan) —
 *   JS ikki marta ishga tushmaydi.
 *
 * ⚠️ Hydratsiyadan OLDIN ishlashi shart — `[locale]/layout.tsx` `<head>` ida.
 */
export const SSR_CONTENT_GUARD = `(function(){
if(window.__mmSsrGuard)return;window.__mmSsrGuard=1;
var d=document,h=d.documentElement;
if(h.id==='__next_error__')return;
var url0=location.pathname+location.search,done=false,seen=[];
var mo=new MutationObserver(function(recs){
if(done)return;
watch();
if(h.id!=='__next_error__')return;
var k=-1,i,j,r,n,ref;
for(i=0;i<recs.length;i++){r=recs[i];if((r.type==='attributes'&&r.target===h)||(r.type==='childList'&&r.removedNodes.length)){k=i;break}}
if(k<0)return;
done=true;mo.disconnect();
if(!d.body||!/Application error: a (client|server)-side exception/.test(d.body.textContent||''))return;
if(location.pathname+location.search!==url0){location.reload();return}
for(i=recs.length-1;i>=k;i--){r=recs[i];
if(r.type==='attributes'){if(r.target!==h)continue;if(r.oldValue===null)h.removeAttribute(r.attributeName);else h.setAttribute(r.attributeName,r.oldValue);continue}
for(j=r.addedNodes.length-1;j>=0;j--){n=r.addedNodes[j];if(n.parentNode===r.target)r.target.removeChild(n)}
ref=r.nextSibling&&r.nextSibling.parentNode===r.target?r.nextSibling:null;
for(j=0;j<r.removedNodes.length;j++)r.target.insertBefore(r.removedNodes[j],ref)}
h.setAttribute('data-ssr-restored','');
banner();
if(window.console)console.warn('[ssr-guard] JS yiqildi — server chizgan sahifa tiklandi')});
function watch(){var e=[d.head,d.body];for(var i=0;i<2;i++)if(e[i]&&seen.indexOf(e[i])<0){seen.push(e[i]);mo.observe(e[i],{childList:true})}}
mo.observe(h,{attributes:true,attributeOldValue:true,childList:true});
watch();
function banner(){
var L={uz:["Sahifa to'liq yuklanmadi","Qayta yuklash"],ru:["Страница загрузилась не полностью","Обновить"],en:["The page didn't fully load","Reload"],ar:["لم يتم تحميل الصفحة بالكامل","إعادة التحميل"],zh:["页面未完全加载","重新加载"]};
var t=L[(h.getAttribute('lang')||'uz').slice(0,2)]||L.uz;
var b=d.createElement('div'),s=d.createElement('span'),k=d.createElement('button');
b.setAttribute('role','status');b.setAttribute('data-nosnippet','');b.setAttribute('data-ssr-guard','');
b.style.cssText='position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:2147483647;display:flex;align-items:center;gap:12px;max-width:calc(100% - 32px);padding:6px 6px 6px 16px;border-radius:9999px;background:#fff;color:#1D1D1F;box-shadow:0 8px 30px rgba(0,0,0,.16);font-family:inherit;font-size:15px;line-height:1.3';
s.textContent=t[0];k.type='button';k.textContent=t[1];
k.style.cssText='flex:none;border:0;border-radius:9999px;padding:8px 14px;background:#0071E3;color:#fff;font:inherit;font-weight:600;cursor:pointer';
k.addEventListener('click',function(){location.reload()});
b.appendChild(s);b.appendChild(k);d.body.appendChild(b)}
})();`;
