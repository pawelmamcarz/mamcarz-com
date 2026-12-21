// One anonymous, public HTML document. No forwarded cookies, arbitrary headers or user credentials.
const events = new Set(['audit_started','audit_completed','report_requested','install_clicked','prompt_copied','github_clicked'])
export function target(input) {
  if(typeof input!=='string'||input.length>450||!input||/[\\?#@\s\x00-\x1f]/.test(input)) throw Error()
  const u=new URL(input.includes('://')?input:'https://'+input)
  if(u.protocol!=='https:'||u.port||u.username||u.password||
    !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(u.hostname)||
    /\.(localhost|intranet|invalid|local|internal|onion|lan|home|test|arpa|example)$/.test(u.hostname)) throw Error()
  return u
}
async function limited(message,limit) {
  if(Number(message.headers.get('content-length'))>limit||!message.body)throw Error()
  const reader=message.body.getReader(), decoder=new TextDecoder()
  let size=0,text=''
  while(true){
    const {value,done}=await reader.read()
    if(done)return text+decoder.decode()
    if((size+=value.length)>limit){await reader.cancel();throw Error()}
    text+=decoder.decode(value,{stream:true})
  }
}
async function get(u,kind,signal,depth=0){
  if(depth>3)throw Error()
  const result=await fetch(u.href,{redirect:'manual',signal,headers:{'Accept':'text/'+kind,'User-Agent':'NeuroscienceDesignPreview/1.0 (+https://mamcarz.com/en/neuroscience-design/)'}})
  if([301,302,303,307,308].includes(result.status)&&result.headers.has('location')){
    await result.body?.cancel()
    const to=target(new URL(result.headers.get('location'),u).href)
    if(kind==='css'||to.hostname.replace(/^www\./,'')!==u.hostname.replace(/^www\./,'')) throw Error()
    return get(to,kind,signal,depth+1)
  }
  if(result.status!==200||result.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='text/'+kind)throw Error()
  return {body:await limited(result,kind==='html'?900000:350000),url:u}
}
async function extract(input){
  const signal=AbortSignal.timeout(10500)
  const {body,url}=await get(input,'html',signal)
  let scripts=0,skipped=0,count=0
  const css=[],links=new Map()
  const clean=new HTMLRewriter().on('*',{element(e){
    if(++count>9500)throw Error()
    const tag=e.tagName
    if(tag==='script')scripts++
    if(tag==='link'&&/\bstylesheet\b/i.test(e.getAttribute('rel')||'')){
      try{
        const u=new URL(e.getAttribute('href'),url)
        if(css.length>=5||u.origin!==url.origin||u.username||u.password||!u.pathname.endsWith('.css')||u.href.length>500||!/^\??[\w=.\-]*$/.test(u.search))throw Error()
        css.push([u,e.getAttribute('media')||''])
      }catch{skipped++}
    }
    if(/^(script|noscript|iframe|object|embed|link|base|template|svg|math|audio|video|frame|frameset|source|portal|applet)$/.test(tag)){e.remove();return}
    if(tag==='meta'&&e.getAttribute('name')?.toLowerCase()!=='viewport'){e.remove();return}
    const href=tag==='a'?e.getAttribute('href'):null
    for(const [key] of [...e.attributes]){
      if(!/^(class|id|style|role|aria-(hidden|label|labelledby)|alt|title|for|type|hidden|width|height|open|dir|lang|colspan|rowspan|media)$/.test(key))e.removeAttribute(key)
    }
    if(tag==='meta')e.setAttribute('name','viewport')
    if(href!=null){
      if(!links.has(href))links.set(href,links.size+1)
      e.setAttribute('href','#link'+links.get(href))
    }
    if(tag==='textarea')e.setInnerContent('')
  }})
  const html=await clean.transform(new Response(body, {headers:{'Content-Type':'text/html;charset=UTF-8'}})).text()
  const styles=await Promise.all(css.map(async ([u,media])=>{
    try{return {media,css:(await get(u,'css',signal)).body}}catch{skipped++;return null}
  }))
  return {host:url.hostname,html,styles:styles.filter(Boolean),scripts,skipped}
}
function json(data,status=200){
  return Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'",'Cross-Origin-Resource-Policy':'same-origin'}})
}
export default {async fetch(request,env){
  const u=new URL(request.url)
  if(request.method!=='POST'||request.headers.get('origin')!==u.origin||request.headers.get('content-type')!=='application/json'||u.search)return json({},403)
  if(u.pathname.startsWith('/event/')&&events.has(u.pathname.slice(7))){
    env.COUNTS?.writeDataPoint({blobs:[u.pathname.slice(7)],doubles:[1]})
    return json({ok:true})
  }
  if(u.pathname!=='/audit')return json({},404)
  try{
    const item=JSON.parse(await limited(request,900))
    if(item.consent!==true)return json({},403)
    const page=target(item.url)
    if(page.hostname===u.hostname)throw Error()
    const ip=request.headers.get('cf-connecting-ip')
    if(!ip||!(await env.PER_USER.limit({key:ip})).success||!(await env.TOTAL.limit({key:'public'})).success)return json({},429)
    return json(await extract(page))
  }catch{return json({},400)}
}}
