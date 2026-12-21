import test from 'node:test'
import assert from 'node:assert/strict'
import worker,{target} from './worker.mjs'
test('public URLs only',()=>{
  for(const raw of ['127.0.0.1','[::1]','https://a.com?x=x','https://abc.com:8000','http://abc.com','https://a@b.pl','localhost','0x7f000001','https://a.local','a.b.localhost','https://a.com/#t'])
    assert.throws(()=>target(raw))
  assert.equal(target('mamcarz.com/en/').pathname,'/en/')
})
function request(body,origin='https://demo.com',path='/audit'){
 return new Request('https://demo.com'+path,{method:'POST',headers:{origin,'content-type':'application/json','cf-connecting-ip':'127.0.0.1'},body:JSON.stringify(body)})
}
test('consent, origin and rate limiting before retrieval',async()=>{
 const data={url:'example.org',consent:true}
 assert.equal((await worker.fetch(request({url:'example.org'}),{})).status,403)
 assert.equal((await worker.fetch(request(data,'https://example.org'),{})).status,403)
 assert.equal((await worker.fetch(request(data),{PER_USER:{limit:async()=>({success:false})}})).status,429)
})
test('analytics sends only the event name',async()=>{
 let sample
 await worker.fetch(request({url:'example.org'},undefined,'/event/install_clicked'),{COUNTS:{writeDataPoint(x){sample=x}}})
 assert.deepEqual(sample,{blobs:['install_clicked'],doubles:[1]})
})
