/** Optional AI answers for Yeppo's free chat, from the `yeppo-chat` edge function.
 * Null means "use the local guide": no account, no token configured, a limit, a
 * slow network or any error. Navigation and reports always stay local. */
export type BrainInvoke=(name:string,options:{body:Record<string,unknown>})=>Promise<{data:unknown;error:unknown}>
export type BrainTurn={from:'yeppo'|'visitor';text:string}

export function brainReplyFromPayload(data:unknown):string|null{
 if(!data||typeof data!=='object')return null
 const {available,text}=data as {available?:unknown;text?:unknown}
 return available===true&&typeof text==='string'&&text.trim().length>1?text.trim().slice(0,420):null
}

let off=false
/** Once the server says it has no brain, stop asking for this session. */
export function resetYeppoBrain(){off=false}

export async function askYeppoBrain(invoke:BrainInvoke|null,turns:BrainTurn[],timeoutMs=9000):Promise<string|null>{
 if(!invoke||off||!turns.length)return null
 const body={turns:turns.slice(-6).map(t=>({from:t.from,text:t.text.slice(0,300)}))}
 let timer=0
 try{
  const result=await Promise.race([
   invoke('yeppo-chat',{body}),
   new Promise<null>(resolve=>{timer=window.setTimeout(()=>resolve(null),timeoutMs)}),
  ])
  if(!result||result.error)return null
  const data=result.data as {available?:unknown;reason?:unknown}|null
  if(data&&data.available===false&&data.reason==='unconfigured')off=true
  return brainReplyFromPayload(result.data)
 }catch{return null}finally{window.clearTimeout(timer)}
}
