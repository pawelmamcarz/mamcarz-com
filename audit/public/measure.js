// Runs in the isolated page. Return counts only. No page text or form values.
export function measure(view){
 const {document,innerWidth}=view
 const all=s=>Array.from(document.querySelectorAll(s))
 const shown=e=>e.getClientRects().length&&view.getComputedStyle(e).visibility==='visible'&&!e.closest('[hidden],[aria-hidden=true]')
 const txt=e=>e.textContent.trim()
 const name=e=>!!(txt(e)||e.getAttribute('aria-label')?.trim()||e.title?.trim()||
 e.getAttribute('aria-labelledby')?.split(/\s+/).some(id=>document.getElementById(id)?.textContent.trim())||
 Array.from(e.querySelectorAll('img')).some(i=>i.alt.trim()))
 const controls=all('button,a[href]').filter(shown)
 const fields=all('textarea,select,input:not([type=hidden],[type=button],[type=submit],[type=reset],[type=image])').filter(shown)
 const links=controls.filter(e=>e.tagName==='A')
 const vague=links.filter(e=>/^(więcej|zobacz więcej|kliknij tutaj|tutaj|read more|learn more|click here)$/i.test(txt(e))&&!e.hasAttribute('aria-label')&&!e.hasAttribute('aria-labelledby'))
 const images=all('img').filter(shown)
 const width=innerWidth
 const at=e=>e?e.localName+' #'+(all(e.localName).indexOf(e)+1):''
 const unclear=controls.filter(e=>!name(e))
 const unlabeled=fields.filter(e=>!Array.from(e.labels||[]).some(txt)&&!e.getAttribute('aria-label')?.trim()&&!e.getAttribute('aria-labelledby')&&!e.title)
 const outside=all('body *').find(e=>shown(e)&&e.getBoundingClientRect().right>width+1)
 const small=controls.filter(e=>{const r=e.getBoundingClientRect();return r.width<24&&r.height<24})
 return {
 where:{labels:at(unlabeled[0]),actions:at(unclear[0]),small:at(small[0]),overflow:at(outside),links:at(vague[0]),alt:at(images.find(i=>!i.hasAttribute('alt')))},
 width,overflow:Math.max(0,document.documentElement.scrollWidth-width),
 labels:unlabeled.length,
 actions:unclear.length,
 links:new Set(vague.map(e=>e.getAttribute('href'))).size,
 heading:+(!all('h1').some(e=>shown(e)&&txt(e))),
 alt:images.filter(e=>!e.hasAttribute('alt')).length,
 small:width<600?small.length:0,
 viewport:+(!document.querySelector('meta[name=viewport i]')),
 fields:fields.length,controls:controls.length,images:images.length,anchors:links.length,
 sparse:document.body.innerText.trim().length<60
 }
}
