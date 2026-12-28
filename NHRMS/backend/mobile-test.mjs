import assert from 'node:assert/strict'
const url=process.env.WEB_ORIGIN
const main=await fetch(url)
assert.equal(main.status,200)
const asset=(await main.text()).match(/src="(\/assets\/[^"]+\.js)"/)[1]
assert.equal((await fetch(url+asset)).status,200)
assert.equal((await (await fetch(url+'/api/health')).json()).ok,true)
const response=await fetch(url+'/api/login',{method:'POST',headers:{'Content-Type':'application/json','User-Agent':'Android Mobile'},body:JSON.stringify({company:'NOVARA',role:'hr',email:'HR-001',password:process.env.HR_PASSWORD,platform:true})})
const result=await response.json()
assert.equal(result.options.rp.id,new URL(url).hostname)
assert.equal(result.options.authenticatorSelection.userVerification,'required')
assert(!result.token)
console.log('Trusted HTTPS, UI, database and mobile challenge passed')
