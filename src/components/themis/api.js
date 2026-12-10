const base='https://themis-leaderboard-karimian.aromaticknoll32.chatgpt.site'
async function request(path,profile,body){
 const response=await fetch(base+path,{method:body?'POST':'GET',credentials:'omit',headers:{...(body?{'Content-Type':'application/json'}:{}),...(profile?{Authorization:`Bearer ${profile.id}.${profile.token}`}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(15000)})
 const data=await response.json();if(!response.ok)throw new Error(data.error||'Leaderboard is temporarily unavailable.');return data
}
export const register=profile=>request('/api/register',null,{id:profile.id,token:profile.token,name:profile.name})
export const rankings=()=>request('/api/leaderboard')
export const submitWin=(profile,event)=>request('/api/result',profile,event)
