const $=id=>document.getElementById(id)
async function go(path){
  const r=await fetch(path,{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:$('email').value,password:$('pass').value,invite:$('invite').value})})
  const j=await r.json().catch(()=>({})); $('status').textContent=r.ok?(j.user.email+' · sesión abierta'):(j.error||r.status)
}
$('login').onclick=()=>go('/api/v1/auth/login')
$('register').onclick=()=>go('/api/v1/auth/register')
$('logout').onclick=async()=>{await fetch('/api/v1/auth/logout',{method:'POST',credentials:'include'});$('status').textContent='Sesión cerrada'}
fetch('/api/v1/auth/session',{credentials:'include'}).then(r=>r.json()).then(j=>{$('status').textContent=j.user?j.user.email:'Sin sesión'})
