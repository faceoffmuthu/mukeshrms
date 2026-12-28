import {cloneElement,isValidElement,useEffect,useId,useRef,useState,type ReactElement,type ReactNode} from 'react'
import {roles,type Role} from './hrms'
import {fieldError} from './validation'

const paths:Record<string,string> = {
  grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z', building:'M3 21h18 M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17 M9 7h.01 M15 7h.01 M9 11h.01 M15 11h.01 M9 15h.01 M15 15h.01 M10 21v-3h4v3', shield:'M12 22s7-3.5 7-10V5l-7-3-7 3v7c0 6.5 7 10 7 10z M9 12l2 2 4-4', user:'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z', users:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z M22 21v-2a4 4 0 0 0-3-3.9 M16 3.2a4 4 0 0 1 0 7.6', arrow:'M4 12h15 M13 6l6 6-6 6', back:'M20 12H5 M11 6l-6 6 6 6', chevron:'m9 18 6-6-6-6', down:'m6 9 6 6 6-6', help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z M9 9a3 3 0 1 1 4.4 2.7c-1.1.6-1.4.9-1.4 2.3 M12 17h.01', layers:'m12 2 10 5-10 5L2 7z M2 12l10 5 10-5 M2 17l10 5 10-5', briefcase:'M3 7h18v14H3z M8 7V4h8v3 M3 12a22 22 0 0 0 18 0 M10 14h4', calendar:'M3 5h18v16H3z M16 3v4 M8 3v4 M3 10h18 M8 15h2 M14 15h2', clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z M12 6v6l4 2', timer:'M9 2h6 M12 6a8 8 0 1 0 0 16 8 8 0 0 0 0-16z M12 10v4l2 1 M18 7l2-2', wallet:'M20 8V5H5a2 2 0 0 0 0 4h16v12H5a2 2 0 0 1-2-2V7 M21 12h-5a2 2 0 0 0 0 4h5 M16 14h.01', folder:'M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10H3z', chart:'M3 3v18h18 M8 16v-4 M13 16V8 M18 16V5', trend:'m3 17 6-6 4 4 8-8 M15 7h6v6', book:'M3 4h5a4 4 0 0 1 4 4v13a4 4 0 0 0-4-3H3z M21 4h-5a4 4 0 0 0-4 4v13a4 4 0 0 1 4-3h5z', box:'m12 2 9 5v10l-9 5-9-5V7z M3 7l9 5 9-5 M12 12v10 M7.5 4.5l9 5', file:'M5 3h9l5 5v13H5z M14 3v6h5 M9 13h6 M9 17h6', logout:'M10 3H4v18h6 M9 12h12 M16 7l5 5-5 5', settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M10 2h4l1 3 3 1 3 1v4l-2 2v2l1 3-3 3-3-1h-3l-2 1-3-2v-3l-1-2-3-1V9l3-1 1-2V4z', bell:'M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8 M10 20a2 2 0 0 0 4 0', home:'m3 11 9-8 9 8 M5 10v11h14V10 M10 21v-6h4v6', userPlus:'M15 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z M19 7v6 M16 10h6', search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0z M15 15l5 5', menu:'M4 6h16 M4 12h16 M4 18h16', panel:'M3 4h18v16H3z M9 4v16', check:'m5 12 4 4L19 6', lock:'M5 11h14v10H5z M8 11V7a4 4 0 1 1 8 0v4 M12 15v2', x:'m6 6 12 12 M18 6 6 18', plus:'M12 5v14 M5 12h14', eye:'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z', eyeOff:'m3 3 18 18 M10.5 10.5a2 2 0 0 0 3 3 M6 6C3.4 8 2 12 2 12s3.5 7 10 7c1.5 0 2.8-.4 4-.9 M10 5.2c.6-.1 1.3-.2 2-.2 6.5 0 10 7 10 7s-.7 1.6-2.2 3.2', download:'M12 3v12 M7 10l5 5 5-5 M4 16v5h16v-5', more:'M5 12h.01 M12 12h.01 M19 12h.01', filter:'M3 6h18 M6 12h12 M9 18h6', edit:'m4 16-1 5 5-1L20 8l-4-4z M14 6l4 4', star:'m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-3-5.5 3 1-6.2L3 9.6l6.2-.9z', info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z M12 11v5 M12 8h.01', globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z M2 12h20 M12 2a18 18 0 0 1 0 20 18 18 0 0 1 0-20z', pin:'M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z M12 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z', mail:'M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z m22 6-10 7L2 6', sun:'M12 3v2 M12 19v2 M4.9 4.9l1.4 1.4 M17.7 17.7l1.4 1.4 M3 12h2 M19 12h2 M4.9 19.1l1.4-1.4 M17.7 6.3l1.4-1.4 M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', moon:'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z', monitor:'M3 4h18v12H3z M8 20h8 M12 16v4',
}

export type ThemeMode = 'light' | 'dark' | 'auto'
const themeKey = 'nhrms-theme'
function isNightTime(now = new Date()) {
  const hour = now.getHours()
  return hour >= 18 || hour < 6
}
function msUntilNextBoundary(now = new Date()) {
  const next = new Date(now)
  if (now.getHours() < 6) {
    next.setHours(6, 0, 0, 0)
  } else if (now.getHours() < 18) {
    next.setHours(18, 0, 0, 0)
  } else {
    next.setDate(next.getDate() + 1)
    next.setHours(6, 0, 0, 0)
  }
  return Math.max(1000, next.getTime() - now.getTime())
}
export function useTheme() {
  const [mode, setMode] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(themeKey)
      return saved === 'light' || saved === 'dark' || saved === 'auto' ? saved : 'auto'
    } catch {
      return 'auto'
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(themeKey, mode)
    } catch {}
    const apply = () => {
      const dark = mode === 'dark' || (mode === 'auto' && isNightTime())
      document.documentElement.classList.toggle('dark', dark)
    }
    apply()
    if (mode !== 'auto') return
    let timer = 0
    const schedule = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        apply()
        schedule()
      }, msUntilNextBoundary())
    }
    schedule()
    const onVisible = () => {
      if (document.visibilityState === 'visible') apply()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [mode])
  return [mode, setMode] as const
}

export function ThemeSwitch({mode,onChange}:{mode:ThemeMode;onChange:(m:ThemeMode)=>void}) {
  const items:[ThemeMode,string,string,string][]= [
    ['light','sun','Light','Light mode'],
    ['dark','moon','Dark','Dark mode'],
    ['auto','monitor','Auto','Auto (Day: Light · Night: Dark)'],
  ]
  return <div role="group" aria-label="Color theme" className="inline-flex items-center rounded-full border border-[#ECEEF7] bg-white p-1 shadow-[0_4px_14px_rgba(87,75,158,0.05)] dark:border-line dark:bg-[#1B1D33]">
    {items.map(([id,icon,label,tip])=>{
      const active=mode===id
      return <button key={id} type="button" aria-pressed={active} title={tip} onClick={()=>onChange(id)} className={`inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-bold transition ${active?'bg-gradient-to-r from-[#7263BD] to-[#574B9E] text-white shadow-sm':'text-muted hover:text-ink dark:hover:text-white'}`}>
        <Icon name={icon} size={14}/>
        <span className="hidden md:inline">{label}</span>
      </button>
    })}
  </div>
}
export function Icon({name,size=20,className=''}:{name:string;size?:number;className?:string}) {return <svg aria-hidden="true" className={`shrink-0 ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]??paths.grid}/></svg>}

export function Brand({light=false,compact=false}:{light?:boolean;compact?:boolean}) {
  return <div className="flex items-center whitespace-nowrap">
    <span className={`relative block overflow-hidden rounded-xl bg-white ${compact?'size-10':'h-[58px] w-[150px] sm:w-[168px]'}`}>
      <img src="/anzen-nid-logo.jpeg" alt="ANZEN NID — Secure, Manage, Grow" className={`absolute max-w-none ${compact?'left-0 top-0 h-10 w-[71px]':'left-0 top-[-9px] h-[84px] w-[148px]'}`} />
    </span>
  </div>
}

export const card='rounded-[22px] border border-[#ECEEF7] bg-white shadow-[0_12px_32px_rgba(87,75,158,0.055)] dark:border-line dark:bg-[#1B1D33] dark:shadow-[0_12px_32px_rgba(0,0,0,0.28)]'
export const input='h-11 w-full rounded-xl border border-line bg-[#F8F9FD] px-3.5 text-ink placeholder:text-muted focus-visible:outline-royal transition-colors dark:bg-[#141628]'
export const primary='inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#7263BD] to-[#574B9E] px-5 py-2 font-semibold text-white shadow-[0_8px_20px_rgba(87,75,158,0.25)] hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-55 transition'
export const accent='inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FF7A9E] to-[#F45B89] px-5 py-2 font-semibold text-white shadow-[0_8px_20px_rgba(244,91,137,0.28)] hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-55 transition'
export const secondary='inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line bg-white px-4 py-2 font-semibold text-ink hover:border-[#C9C2EC] hover:bg-[#F3F1FC] disabled:cursor-not-allowed disabled:text-slate-400 transition dark:bg-[#22243E] dark:hover:bg-[#2B2D4E]'
export const ghost='inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl px-2.5 font-semibold text-muted hover:bg-[#F3F1FC] hover:text-royal transition dark:hover:bg-[#262847] dark:hover:text-[#B9AEF2]'

export function Badge({value}:{value:string}) {
  const group=/^(active|approved|present|verified|completed|ready|available|resolved|assigned|open)$/i.test(value)
    ?'bg-[#E6F7F0] text-[#178252] dark:bg-[#173B2E] dark:text-[#6EE7B7]'
    :/pending|late|screening|review|unread/i.test(value)
      ?'bg-coral-soft text-[#D13F6C] dark:bg-[#461E2F] dark:text-[#FDA4BF]'
      :/absent|inactive|rejected/i.test(value)
        ?'bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200'
        :/leave|offer/i.test(value)
          ?'bg-[#EFEBFB] text-violet-deep dark:bg-[#2C2752] dark:text-[#C5BAFF]'
          :'bg-[#EEF1FB] text-royal dark:bg-[#2A2850] dark:text-[#C5BAFF]'
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap ${group}`}><span className="size-1.5 rounded-full bg-current"/>{value}</span>
}

export const initials=(name:string)=>name.split(' ').slice(0,2).map(w=>w[0]).join('')

export function Avatar({name,index=0,photo,size='md'}:{name:string;index?:number;photo?:File;size?:'sm'|'md'|'lg'}) {
  const [url,setUrl]=useState('')
  const dims=size==='lg'?'size-16 text-lg':size==='sm'?'size-8 text-xs':'size-9 text-xs'
  useEffect(()=>{if(!photo){setUrl('');return}const src=URL.createObjectURL(photo);setUrl(src);return()=>URL.revokeObjectURL(src)},[photo])
  if(url&&photo)return <img className={`${dims} shrink-0 rounded-full object-cover ring-2 ring-white`} alt={name} src={url}/>
  return <span aria-hidden="true" className={`${dims} grid shrink-0 place-items-center rounded-full font-bold ring-2 ring-white ${['bg-[#EFEBFB] text-[#574B9E]','bg-[#FDE7EF] text-[#D13F6C]','bg-[#E6F7F0] text-[#178252]','bg-[#EEF2FF] text-[#4338CA]'][index%4]}`}>{initials(name)}</span>
}

export function Dialog({title,children,onClose}:{title:string;children:ReactNode;onClose:()=>void}) {
  const ref=useRef<HTMLDialogElement>(null),id=useId()
  useEffect(()=>{const el=ref.current;el?.showModal();return()=>el?.close()},[])
  return <dialog ref={ref} aria-labelledby={id} onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===e.currentTarget){const b=e.currentTarget.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)onClose()}}} className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl overflow-auto rounded-[24px] border border-line bg-white p-0 text-ink shadow-2xl backdrop:bg-[#22243A]/45 backdrop:backdrop-blur-[2px] dark:bg-[#1B1D33]">
    <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-line bg-white px-5 py-3 dark:bg-[#1B1D33]">
      <h2 id={id} className="text-lg font-bold text-navy">{title}</h2>
      <button className={ghost} onClick={onClose} aria-label="Close dialog"><Icon name="x"/></button>
    </div>
    <div className="p-5">{children}</div>
  </dialog>
}

export function Field({label,children}:{label:string;children:ReactNode}) {
  const ref=useRef<HTMLLabelElement>(null)
  const errorId=useId()
  const [touched,setTouched]=useState(false)
  const [error,setError]=useState<string>()
  const child=isValidElement(children)?children as ReactElement<any>:undefined
  const required=!!child?.props.required||label.includes('*')
  const cleanLabel=label.replace(/\*/g,'').replace(/\s+/g,' ').trim()
  const validate=(control?:HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement)=>{
    if(!control)return undefined
    if(control instanceof HTMLInputElement&&control.type==='file'){
      return required&&!control.files?.length?`Choose a file for ${cleanLabel.toLowerCase()}.`:undefined
    }
    return fieldError(cleanLabel,String(control.value??''),!required)
  }
  useEffect(()=>{
    const form=ref.current?.closest('form')
    if(!form)return
    const onSubmit=()=>{
      const control=ref.current?.querySelector('input,select,textarea') as HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement|null
      const next=validate(control??undefined)
      setError(next)
      if(next){setTouched(true);setError(next)}
    }
    form.addEventListener('submit',onSubmit,true)
    return()=>form.removeEventListener('submit',onSubmit,true)
  },[label,required])
  const control=child&&['input','select','textarea'].includes(String(child.type))
    ?cloneElement(child,{
      'aria-invalid':!!error||undefined,
      'aria-describedby':error?errorId:child.props['aria-describedby'],
      className:`${child.props.className??''} ${error?'border-rose-500 focus-visible:outline-rose-500':''}`.trim(),
      onBlur:(event:any)=>{
        child.props.onBlur?.(event)
        setTouched(true)
        setError(validate(event.currentTarget) as string|undefined)
      },
      onChange:(event:any)=>{
        child.props.onChange?.(event)
        if(touched)setError(validate(event.currentTarget) as string|undefined)
      },
    })
    :children
  return <label ref={ref} className="grid gap-1.5 text-xs font-semibold text-navy">{label}{control}{error&&<span id={errorId} role="alert" className="text-xs font-medium text-rose-700 dark:text-rose-300">{error}</span>}</label>
}

export function Orbit({small=false}:{small?:boolean}) {
  return <svg aria-hidden="true" viewBox="0 0 600 500" preserveAspectRatio="xMidYMid slice" className="pointer-events-none absolute inset-0 h-full w-full">
    <defs>
      <radialGradient id={small?'orb-mini':'orb-large'} cx="75%" cy="25%" r="65%">
        <stop offset="0%" stopColor="#FF7A9E" stopOpacity=".22"/>
        <stop offset="100%" stopColor="#574B9E" stopOpacity="0"/>
      </radialGradient>
    </defs>
    <rect width="100%" height="100%" fill={`url(#${small?'orb-mini':'orb-large'})`}/>
    <g fill="none" stroke="#FFFFFF" strokeOpacity=".12" transform={small?'translate(210 10)':'translate(0 0)'}>
      <circle cx="480" cy="110" r="140"/>
      <circle cx="480" cy="110" r="220"/>
      <circle cx="110" cy="400" r="160"/>
    </g>
  </svg>
}

export function AuthArt() {
  return <div className="relative isolate overflow-hidden rounded-[28px] bg-gradient-to-br from-[#574B9E] via-[#6658B3] to-[#7B6CC8] text-white shadow-[0_24px_60px_rgba(87,75,158,0.28)] lg:min-h-[636px]">
    <Orbit/>
    <div className="relative mx-auto flex min-h-[560px] max-w-[520px] flex-col px-6 pt-8 pb-8 sm:px-10 lg:min-h-[636px] lg:px-11 lg:pt-10">
      <div className="flex items-center gap-2 self-start rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold tracking-[.12em] text-white/95 backdrop-blur-sm">
        <span className="size-2 rounded-full bg-[#FF7A9E]"/> THE PEOPLE PLATFORM
      </div>
      <div className="relative mt-8 flex min-h-[290px] flex-1 items-center justify-center sm:min-h-[320px]">
        <div className="relative w-full max-w-[350px] rounded-[24px] border border-white/20 bg-white/12 p-5 shadow-[0_24px_64px_rgba(29,21,71,0.38)] backdrop-blur-md">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-white/95">Attendance Overview</span>
            <span className="rounded-full border border-white/25 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold">Monthly</span>
          </div>
          <div className="relative mt-4">
            <div className="ml-auto w-fit rounded-xl bg-[#2E2759] px-3 py-1.5 text-right shadow-lg">
              <div className="text-sm font-extrabold">94.2%</div>
              <div className="text-[10px] text-white/75">Present</div>
            </div>
            <svg viewBox="0 0 300 90" className="mt-1 w-full" aria-hidden="true">
              <defs>
                <linearGradient id="auth-wave" x1="0" y1="0" x2="0" y2="1">
                  <stop stopColor="#FF7A9E" stopOpacity=".45"/>
                  <stop offset="1" stopColor="#FF7A9E" stopOpacity="0"/>
                </linearGradient>
              </defs>
              <path d="M0 72C40 72 52 44 88 50S142 74 178 44 224 22 256 36 282 28 300 20V90H0Z" fill="url(#auth-wave)"/>
              <path d="M0 72C40 72 52 44 88 50S142 74 178 44 224 22 256 36 282 28 300 20" fill="none" stroke="#FF88AA" strokeWidth="3" strokeLinecap="round"/>
              <circle cx="222" cy="30" r="6" fill="#FFFFFF" stroke="#FF7A9E" strokeWidth="3"/>
            </svg>
          </div>
          <div className="mt-2 flex justify-between text-[11px] text-white/70">
            {['Jul','Aug','Sep','Oct','Nov'].map(n=><span key={n}>{n}</span>)}
            <span className="rounded-full bg-white px-2 py-0.5 font-bold text-[#574B9E]">Dec</span>
          </div>
        </div>
        <div className="absolute -right-1 top-1 flex rotate-[5deg] items-center gap-3 rounded-[20px] bg-gradient-to-br from-[#FF7A9E] to-[#F45B89] p-3.5 text-white shadow-[0_18px_40px_rgba(244,91,137,0.42)] sm:-right-4">
          <span className="grid size-9 place-items-center rounded-xl bg-white/20"><Icon name="wallet" size={18}/></span>
          <div>
            <div className="text-[11px] font-medium text-white/85">Monthly Payroll</div>
            <div className="text-base font-extrabold">₹7.4L</div>
          </div>
        </div>
        <div className="absolute -left-1 bottom-1 w-48 -rotate-[4deg] rounded-[18px] bg-white p-3.5 text-[#22243A] shadow-[0_18px_40px_rgba(29,21,71,0.28)] sm:-left-4">
          <div className="flex items-center justify-between text-xs font-bold">
            <span>Onboarding</span>
            <span className="text-[#22B573]">75%</span>
          </div>
          <div className="mt-2 h-1.5 rounded-full bg-[#ECEEF7]">
            <div className="h-1.5 w-3/4 rounded-full bg-[#22B573]"/>
          </div>
          <span className="mt-2 inline-block rounded-full bg-coral-soft px-2 py-0.5 text-[10px] font-bold text-[#D13F6C]">2 pending</span>
        </div>
      </div>
      <div className="relative mt-8 border-t border-white/15 pt-6">
        <h2 className="text-[28px] font-extrabold leading-tight tracking-[-.035em]">Built around your people.</h2>
        <p className="mt-2 max-w-[340px] text-sm leading-6 text-white/80">From first hire to payday, keep your people, attendance, and payroll in sync.</p>
      </div>
    </div>
  </div>
}

export function RoleTile({role,onClick}:{role:Role;onClick:()=>void}) {
  const r=roles[role]
  const tileTone=role==='owner'
    ?'bg-gradient-to-br from-[#7263BD] to-[#574B9E] text-white'
    :role==='hr'
      ?'bg-[#EFEBFB] text-[#574B9E]'
      :'bg-gradient-to-br from-[#FF7A9E] to-[#F45B89] text-white'
  return <button onClick={onClick} className="group flex min-h-[86px] w-full items-center gap-4 rounded-[20px] border border-[#ECEEF7] bg-white px-4 py-3 text-left shadow-[0_8px_24px_rgba(87,75,158,0.05)] hover:border-[#C9C2EC] hover:bg-[#FAF9FF] transition dark:border-line dark:bg-[#1B1D33] dark:hover:bg-[#242642]">
    <span className={`grid size-12 shrink-0 place-items-center rounded-2xl shadow-sm ${tileTone}`}><Icon name={r.icon} size={22}/></span>
    <span className="min-w-0 flex-1">
      <span className="block text-base font-bold tracking-[-.02em] text-ink">{r.title}</span>
      <span className="mt-0.5 block text-xs leading-5 text-muted sm:text-sm">{r.desc}</span>
    </span>
    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#F3F1FC] text-royal group-hover:bg-gradient-to-r group-hover:from-[#7263BD] group-hover:to-[#574B9E] group-hover:text-white transition">
      <Icon name="arrow" size={16}/>
    </span>
  </button>
}
