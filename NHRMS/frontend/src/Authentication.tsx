import GoogleLogin from './GoogleLogin'
import {authenticate} from './api'
import {useEffect,useState,type FormEvent} from 'react'
import {companies,roles,type Company,type Role} from './hrms'
import {AuthArt,Brand,Dialog,Field,Icon,RoleTile,ThemeSwitch,ghost,input,primary,useTheme} from './ui'
import {fieldError} from './validation'

export type Session={role:Role;company:Company;remember?:boolean;onboardingId?:string}
export default function Authentication({onLogin}:{onLogin:(s:Session)=>void}){
  const [theme,setTheme]=useTheme()
  const [role,setRole]=useState<Role|null>(null),[company,setCompany]=useState('NOVARA'),[id,setId]=useState(''),[pass,setPass]=useState(''),[show,setShow]=useState(false),[remember,setRemember]=useState(true),[error,setError]=useState(''),[credentialError,setCredentialError]=useState(''),[modal,setModal]=useState<'help'|'reset'|null>(null),[reset,setReset]=useState(false)
  const [config,setConfig]=useState({clientId:'',workspaces:Object.entries(companies).map(([key,c])=>({key,name:c.name}))})
  useEffect(()=>{fetch('/api/sign-in').then(r=>r.json()).then(setConfig).catch(()=>setError('Unable to connect to the login service.'))},[])
  async function googleLogin(credential:string){
    if(!role)return
    try{onLogin(await authenticate(company,role,'','',remember,credential))}
    catch(e){setError(e instanceof Error&&e.cause==='device'?e.message:'Google sign-in failed. Check your workspace, role and registered email.')}
  }
  const r=role?roles[role]:null
  const open=(next:Role|null)=>{setRole(next);setId('');setPass('');setError('');setCredentialError('');setShow(false)}
  async function login(e:FormEvent){
    e.preventDefault()
    if(!role)return
    if(role==='employee'){
      const issue=fieldError('Email',id)
      if(issue){setError(issue);return}
    }
    try{onLogin(await authenticate(company.trim().toUpperCase(),role,id.trim(),pass,remember))}
    catch(e){
      if(e instanceof Error&&/invalid credentials|expired session/i.test(e.message)){
        setCredentialError('Login details do not match this workspace. Check the username or password.')
        setError('')
      }else setError('Unable to sign in right now. Check your connection and try again.')
    }
  }
  return <div className="flex min-h-dvh w-full flex-col overflow-x-hidden bg-white dark:bg-[#111221]">
    <div className="flex w-full flex-1 flex-col bg-white dark:bg-[#111221]">
      <header className="border-b border-line/70 bg-white/90 backdrop-blur-sm dark:bg-[#111221]/90">
        <div className="mx-auto flex min-h-[72px] w-full max-w-[1440px] items-center justify-between gap-2 px-5 sm:px-10 lg:px-12">
          <Brand/>
          <div className="flex items-center gap-2">
            <ThemeSwitch mode={theme} onChange={setTheme}/>
            <button className={ghost} onClick={()=>{setModal('help');setReset(false)}}><Icon name="help" size={18}/><span className="hidden sm:inline">Help center</span></button>
          </div>
        </div>
      </header>
      <main className="mx-auto grid w-full flex-1 items-center gap-8 px-5 py-8 sm:px-10 lg:grid-cols-[1fr_1.04fr] lg:gap-14 lg:px-12 lg:py-9">
        <section className="mx-auto w-full max-w-[500px] lg:mx-0 lg:justify-self-center">
          {r
            ?<button onClick={()=>open(null)} className={`${ghost} -ml-2 mb-3`}><Icon name="back" size={17}/>All portals</button>
            :<div className="mb-5 inline-flex items-center gap-2 rounded-full bg-[#EFEBFB] px-3.5 py-1.5 text-[11px] font-bold tracking-[.12em] text-violet-deep"><Icon name="grid" size={13}/> PEOPLE WORKSPACE</div>}
          <h1 className="text-[36px] leading-[1.08] font-extrabold tracking-[-.045em] text-navy sm:text-[48px]">
            {r?<>{r.title}<br/><span className="text-royal">login.</span></>:<>Welcome to your<br className="hidden min-[370px]:block"/> <span className="text-royal">people workspace.</span></>}
          </h1>
          {r?<>
            <p className="mt-3 text-base leading-7 text-muted">Sign in to access your {r.title.toLowerCase()} workspace.</p>
            <form className="mt-5 grid gap-3.5" onSubmit={login}>
              {config.workspaces.length>1&&<Field label="Workspace"><select className={input} value={company} onChange={e=>{setCompany(e.target.value);setError('')}}>{config.workspaces.map(w=><option key={w.key} value={w.key}>{w.name}</option>)}</select></Field>}
              <Field label={role==='employee'?'Email':'Email or employee ID'}><input className={input} autoComplete="username" required type={role==='employee'?'email':'text'} value={id} onChange={e=>{setId(e.target.value);setError('');setCredentialError('')}} placeholder={role==='employee'?'Enter your email':'Enter your email or ID'}/></Field>
              <Field label="Password"><span className="relative block"><input className={`${input} pr-12`} autoComplete="current-password" required type={show?'text':'password'} value={pass} onChange={e=>{setPass(e.target.value);setError('');setCredentialError('')}} placeholder="Enter your password"/><button type="button" onClick={()=>setShow(!show)} aria-pressed={show} aria-label={show?'Hide password':'Show password'} className={`${ghost} absolute right-0 top-0`}><Icon name={show?'eyeOff':'eye'} size={18}/></button></span>{credentialError&&<span role="alert" className="text-xs font-medium text-rose-700">{credentialError}</span>}</Field>
              <div className="flex flex-wrap items-center justify-between"><label className="flex min-h-11 items-center gap-2 text-muted"><input type="checkbox" className="size-4 accent-royal" checked={remember} onChange={e=>setRemember(e.target.checked)}/>Remember me for this tab</label><button type="button" onClick={()=>{setReset(false);setModal('reset')}} className={`${ghost} text-royal`}>Forgot password?</button></div>
              {error&&<p role="alert" className="rounded-xl bg-coral-soft p-3 text-[#B92D58]">{error}</p>}
              <button className={`${primary} w-full`}>Log in <Icon name="arrow" size={17}/></button>
            </form>
            <GoogleLogin key={role+company} clientId={config.clientId} login={googleLogin}/>
          </>:<>
            <p className="mt-4 max-w-[440px] text-base leading-7 text-muted">One calm place to manage teams, attendance, payroll, and onboarding.</p>
            <div className="mt-7 mb-3 flex items-center gap-3"><h2 className="text-[11px] font-bold tracking-[.12em] text-muted">SELECT A PORTAL</h2><span className="h-px flex-1 bg-line"/></div>
            <div className="grid gap-3">{(Object.keys(roles) as Role[]).map(key=><RoleTile key={key} role={key} onClick={()=>open(key)}/>)}</div>
            <div className="mt-6 flex items-center gap-2 text-xs font-medium text-muted"><Icon name="lock" size={16} className="text-royal"/>Role-based access · Google Sign-In ready</div>
          </>}
        </section>
        <AuthArt/>
      </main>
      <footer className="border-t border-line/70 bg-white dark:bg-[#111221]">
        <div className="mx-auto flex min-h-[56px] flex-wrap items-center justify-between gap-x-3 px-5 py-2 text-xs text-muted sm:px-10 lg:px-12">
          <span>© {new Date().getFullYear()} ANZEN NID</span>
          <span className="flex items-center gap-2"><span className="size-2 rounded-full bg-[#22B573]"/> Interactive workspace · Demo data</span>
        </div>
      </footer>
    </div>
    {modal&&<Dialog title={modal==='help'?'ANZEN NID help center':'Reset your password'} onClose={()=>setModal(null)}>{modal==='help'?<div className="space-y-4 leading-6 text-muted"><p>Choose your workspace and sign in with your assigned account. Contact HR for access.</p></div>:reset?<p role="status" className="rounded-xl bg-[#EFEBFB] p-3 text-violet-deep">This prototype does not send reset emails. Use the demo sign-in to continue.</p>:<form className="grid gap-4" onSubmit={e=>{e.preventDefault();setReset(true)}}><Field label="Email"><input type="email" className={input} required placeholder="name@company.com"/></Field><button className={primary}>Request password reset</button></form>}</Dialog>}
  </div>
}
