import {measure} from './measure.js'
// Parse into a template, then construct a restricted document. Never assign
// untrusted markup to an active page. Drop network attributes and event handlers.
const tags=new Set(('div p section main nav footer header address h1 h2 h3 h4 h5 h6 blockquote br hr a span b i u em strong s small code pre abbr article aside time mark sup sub picture img figure figcaption ol ul li dl dt dd details summary button label input textarea select option fieldset legend table caption tbody thead tfoot tr td th colgroup col form style').split(' '))
const attrs=/^(class|id|style|role|aria-(hidden|label|labelledby)|alt|title|for|hidden|width|height|open|dir|lang|colspan|rowspan|media)$/
function render(doc,html,styles){
 const template=doc.createElement('template')
 template.innerHTML=html
 let count=0
 function copy(src,parent,depth){
   if(depth>100||++count>18000)throw Error()
   if(src.nodeType===3){parent.append(src.textContent);return}
   if(src.nodeType!==1||src.namespaceURI!=='http://www.w3.org/1999/xhtml')return
   const tag=src.localName
   if(tag==='meta'&&src.name==='viewport'){doc.head.append(src.cloneNode(false));return}
   if(['noscript','script','template','iframe','object','embed','base','link','meta'].includes(tag))return
   const el=doc.createElement(tags.has(tag)?tag:'div')
   for(const a of src.attributes)if(attrs.test(a.name))el.setAttribute(a.name,a.value)
   if(tag==='input'&&['hidden','button','reset','submit','image','checkbox','radio','range'].includes(src.type))el.type=src.type
   if(tag==='a'&&src.hasAttribute('href'))el.setAttribute('href','#'+src.getAttribute('href').replace(/[^a-z0-9]/gi,'').slice(0,40))
   if(['input','textarea','form','select'].includes(tag))el.setAttribute('autocomplete','off')
   parent.append(el)
   for(const child of src.childNodes)copy(child,el,depth+1)
 }
 for(const sheet of styles){
   const el=doc.createElement('style');el.media=sheet.media;el.textContent=sheet.css;doc.head.append(el)
 }
 for(const child of template.content.childNodes)copy(child,doc.body,0)
 const stop=doc.createElement('style');stop.textContent='*{animation:none!important;transition:none!important}';doc.head.append(stop)
}
async function inspect(data){
 const frame=document.createElement('iframe')
 frame.setAttribute('sandbox','allow-same-origin')
 frame.setAttribute('aria-hidden','true')
 frame.inert=true
 frame.tabIndex=-1
 frame.style.cssText='position:fixed;left:-20000px;top:0;width:390px;height:900px;visibility:visible;opacity:0;pointer-events:none;border:0'
 const ready=new Promise(resolve=>frame.onload=resolve)
 frame.srcdoc='<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; form-action \'none\'; base-uri \'none\'"><body></body>'
 document.body.append(frame)
 try{
   await Promise.race([ready,new Promise((_,reject)=>setTimeout(reject,4000))])
   render(frame.contentDocument,data.html,data.styles)
   return [390,1440].map(width=>{
     frame.style.width=width+'px'
     void frame.offsetWidth
     return measure(frame.contentWindow)
   })
 }finally{frame.remove()}
}
export async function review(demo,url,consent){
 if(!demo&&!consent)throw Error()
 const res=demo?await fetch('/example'):await fetch('/audit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url,consent}),signal:AbortSignal.timeout(16000)})
 if(!res.ok)throw Error(res.status)
 const data=demo?{html:await res.text(),scripts:0,styles:[],skipped:0}:await res.json()
 return {host:data.host,scripts:data.scripts,skipped:data.skipped,results:await inspect(data)}
}
