import {useId,useState} from 'react'
import {dateAt,money,monthName,type Role,type Store,type Entry} from './hrms'
import {Avatar,Badge,Icon,card,ghost} from './ui'

export function Progress({value}:{value:string}) {
  const n=Math.min(100,Math.max(0,parseFloat(value)||0))
  return <div className="flex min-w-20 items-center gap-2.5">
    <div role="progressbar" aria-label="Progress" aria-valuenow={n} className="h-1.5 flex-1 rounded-full bg-[#ECEEF7]">
      <div className="h-1.5 rounded-full bg-[#22B573] transition-all" style={{width:`${n}%`}}/>
    </div>
    <span className="text-xs font-bold text-ink">{n}%</span>
  </div>
}

export function LineChart({title,subtitle,series,format=(n)=>String(n),weekly=false,ceiling}:{title:string;subtitle:string;series:number[];format?:(n:number)=>string;weekly?:boolean;ceiling?:number}) {
  const uid=useId();const [range,setRange]=useState(weekly?'7':'6'),[point,setPoint]=useState<number|null>(null)
  const rangeN=Number(range),values=series.slice(-rangeN),max=ceiling??Math.max(1,...series)*1.08
  const labels=Array.from({length:values.length},(_,i)=>new Intl.DateTimeFormat('en-IN',weekly?{weekday:'short'}:{month:'short'}).format(weekly?new Date(`${dateAt(i-values.length+1)}T12:00`):new Date(new Date().getFullYear(),new Date().getMonth()+i-values.length+1,1)))
  const coords=values.map((n,i)=>[18+(i/Math.max(1,values.length-1))*564,144-n/max*135])
  const path=coords.map((p,i)=>{if(!i)return `M${p[0]} ${p[1]}`;const a=coords[i-1],mid=(a[0]+p[0])/2;return `C${mid} ${a[1]} ${mid} ${p[1]} ${p[0]} ${p[1]}`}).join(' ')
  return <section className={`${card} min-w-0 p-5`}>
    <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
      <div><h2 className="text-base font-bold text-navy">{title}</h2><p className="mt-0.5 text-xs text-muted">{subtitle}</p></div>
      <select aria-label={`${title} range`} className="h-9 rounded-full border border-line bg-[#F8F9FD] px-3 text-xs font-semibold text-ink" value={range} onChange={e=>{setRange(e.target.value);setPoint(null)}}>{(weekly?[7,5]:[6,3]).map(n=><option key={n} value={n}>Last {n} {weekly?'days':'months'}</option>)}</select>
    </div>
    <div aria-live="polite" className="mb-2 min-h-5 text-xs font-bold text-royal">{point===null?`${labels.at(-1)??''}: ${format(values.at(-1)??0)}`:`${labels[point]}: ${format(values[point])}`}</div>
    <div className="relative flex gap-2">
      <div aria-hidden="true" className="flex h-[147px] flex-col justify-between pb-2 text-right text-[11px] tabular-nums text-muted">{[1,.75,.5,.25,0].map((f)=><span key={f}>{format(Math.round(max*f))}</span>)}</div>
      <div className="min-w-0 flex-1">
        <svg className="block h-[144px] w-full overflow-visible" viewBox="0 0 600 144" preserveAspectRatio="none" role="img" aria-label={`${title}: ${values.map((n,i)=>`${labels[i]} ${format(n)}`).join(', ')}`}>
          <defs><linearGradient id={uid} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#FF7A9E" stopOpacity=".24"/><stop offset="1" stopColor="#6355AD" stopOpacity=".02"/></linearGradient></defs>
          {[9,43,77,110,143].map(y=><path key={y} d={`M0 ${y}H600`} stroke="#E6E9F4" strokeDasharray="5 4"/>)}
          <path d={`${path} L582 144H18Z`} fill={`url(#${uid})`}/>
          <path d={path} fill="none" stroke="#F45B89" strokeWidth="2.5" vectorEffect="non-scaling-stroke"/>
          {coords.map(([x,y],i)=><circle key={i} cx={x} cy={y} r={point===i?7:4} fill={point===i?'#F45B89':'white'} stroke="#F45B89" strokeWidth="2" vectorEffect="non-scaling-stroke"/>)}
        </svg>
        <div className="flex justify-between">{labels.map((l,i)=><button key={`${l}-${i}`} aria-pressed={point===i} className="min-h-10 min-w-10 rounded-full px-1 text-xs font-semibold text-muted hover:bg-[#EFEBFB]" onMouseEnter={()=>setPoint(i)} onMouseLeave={()=>setPoint(null)} onClick={()=>setPoint(i)}>{l}</button>)}</div>
      </div>
    </div>
  </section>
}

export function Metric({label,value,icon,note,index=0,onClick,active=false}:{label:string;value:string|number;icon:string;note:string;index?:number;onClick?:()=>void;active?:boolean}) {
  const pill=index%3===0?'bg-[#EFEBFB] text-violet-deep':index%3===1?'bg-[#E6F7F0] text-[#178252]':'bg-coral-soft text-[#D13F6C]'
  const cls=`${card} relative mt-4 min-w-0 p-4 pt-6 text-left transition ${onClick?'w-full hover:-translate-y-0.5':''} ${active?'ring-2 ring-royal':''}`
  const body=<>
    <span className="absolute -top-4 left-4 grid size-10 place-items-center rounded-2xl bg-gradient-to-br from-[#7263BD] to-[#574B9E] text-white shadow-[0_8px_18px_rgba(87,75,158,0.28)]">
      <Icon name={icon} size={18}/>
    </span>
    <div className="flex items-end justify-between gap-2">
      <div>
        <div className="text-xs font-semibold text-muted">{label}</div>
        <div className="mt-1 text-2xl font-extrabold tracking-tight text-navy">{value}</div>
      </div>
      <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ${pill}`}>{note}</span>
    </div>
  </>
  return onClick?<button type="button" onClick={onClick} aria-pressed={active} className={cls}>{body}</button>:<div className={cls}>{body}</div>
}

export function ProjectCard({entry,onClick,allocation}:{entry:Entry;onClick:()=>void;allocation:Entry[]}) {
  const v=entry.values
  return <article className={`${card} relative mt-4 min-w-0 p-5 pt-7 text-center`}>
    <span className="absolute -top-5 left-1/2 grid size-11 -translate-x-1/2 place-items-center rounded-2xl bg-gradient-to-br from-[#7263BD] to-[#574B9E] text-white shadow-[0_8px_20px_rgba(87,75,158,0.3)]">
      <Icon name="folder" size={20}/>
    </span>
    <button onClick={onClick} className="mt-1 inline-flex items-center justify-center gap-1 text-base font-bold text-navy hover:text-royal">{v[0]} <Icon name="chevron" size={14}/></button>
    <p className="text-xs text-muted">{v[1]} · {v[2]}</p>
    <div className="mt-4 text-left">
      <div className="mb-1 flex justify-between text-xs"><span className="text-muted">Progress</span><span className="font-bold text-ink">{v[5]}</span></div>
      <div className="h-1.5 rounded-full bg-[#ECEEF7]"><div className="h-1.5 rounded-full bg-[#22B573]" style={{width:`${Math.min(100,Math.max(0,parseFloat(v[5])||0))}%`}}/></div>
    </div>
    <div className="mt-4 flex items-center justify-between gap-2 text-xs">
      <span className="text-muted">Due {v[4]} · {allocation.filter(a=>a.values[0]===v[0]).length} assigned</span>
      <Badge value={v[6]}/>
    </div>
  </article>
}

function FloatingCard({icon,title,subtitle,percent,footerLeft,footerRight,tone='pink',onClick}:{icon:string;title:string;subtitle:string;percent:number;footerLeft:string;footerRight:string;tone?:'pink'|'mint';onClick:()=>void}) {
  const pct=Math.min(100,Math.max(0,Math.round(percent)))
  return <article className={`${card} relative mt-5 flex flex-col p-5 pt-8 text-center transition hover:-translate-y-0.5`}>
    <span className="absolute -top-5 left-1/2 grid size-11 -translate-x-1/2 place-items-center rounded-2xl bg-gradient-to-br from-[#7263BD] to-[#574B9E] text-white shadow-[0_10px_22px_rgba(87,75,158,0.32)]">
      <Icon name={icon} size={20}/>
    </span>
    <button onClick={onClick} className="text-base font-bold text-navy hover:text-royal">{title}</button>
    <p className="mt-0.5 text-xs text-muted">{subtitle}</p>
    <div className="mt-4 text-left">
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="font-medium text-muted">Progress</span>
        <span className="font-bold text-ink">{pct}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-[#ECEEF7] dark:bg-[#2A2C46]">
        <div className="h-1.5 rounded-full bg-[#22B573]" style={{width:`${pct}%`}}/>
      </div>
    </div>
    <div className="mt-4 flex items-center justify-between gap-2 text-xs">
      <span className="font-medium text-muted">{footerLeft}</span>
      <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${tone==='mint'?'bg-[#E6F7F0] text-[#178252]':'bg-coral-soft text-[#D13F6C]'}`}>{footerRight}</span>
    </div>
  </article>
}

type Props={role:Role;name:string;company:string;store:Store;own:(key:string)=>Entry[];go:(key:string)=>void;create:(key:string)=>void;clock:()=>void;details:(key:string,row:Entry)=>void;present:number;unread:number}
export default function Dashboard({role,name,store,own,go,create,clock,details,present}:Props) {
  const employee=role==='employee', people=store.people, total=people.length
  const leaveToday=store.attendance.filter(r=>r.values.at(-1)==='On leave').length
  const pending=(k:string)=>store[k].filter(r=>r.values.at(-1)==='Pending').length
  const payrollTotal=store.payroll.reduce((a,r)=>a+(Number(r.values[9].replace(/[^\d.]/g,''))||0),0)
  const att=own('attendance').find(r=>r.values[1]===dateAt()), checked=Boolean(att&&att.values[2]!=='—'&&att.values[3]==='—'), done=Boolean(att&&att.values[3]!=='—')
  const balance=Math.max(0,18-own('leave').filter(r=>r.values[1]==='Annual leave'&&r.values.at(-1)==='Approved').reduce((sum,r)=>sum+Math.max(1,Math.round((Date.parse(r.values[3])-Date.parse(r.values[2]))/86400000)+1),0))

  const [railTab,setRailTab]=useState<'primary'|'secondary'>('primary')
  const [heroRange,setHeroRange]=useState<'6'|'10'>('10')
  const heroUid=useId()

  // Hero chart series
  const attendanceRate=total?Math.round((present/total)*100):0
  const baseSeries=employee
    ?[6.5,7.8,8.0,8.7,7.9,7.5,parseFloat(att?.values[4]??'')||8.2]
    :[76,81,79,86,84,88,91,87,90,attendanceRate||92]
  const series=employee?baseSeries:baseSeries.slice(-Number(heroRange))
  const labels=employee
    ?['Mon','Tue','Wed','Thu','Fri','Sat','Today']
    :Array.from({length:series.length},(_,i)=>new Intl.DateTimeFormat('en-IN',{month:'short'}).format(new Date(new Date().getFullYear(),new Date().getMonth()+i-series.length+1,1)))
  const [activeIdx,setActiveIdx]=useState<number>(series.length-1)
  const safeIdx=Math.min(activeIdx,series.length-1)
  const maxVal=employee?10:100
  const coords=series.map((n,i)=>[20+(i/Math.max(1,series.length-1))*540,124-(n/maxVal)*102])
  const heroPath=coords.map((p,i)=>{if(!i)return `M${p[0]} ${p[1]}`;const a=coords[i-1],mid=(a[0]+p[0])/2;return `C${mid} ${a[1]} ${mid} ${p[1]} ${p[0]} ${p[1]}`}).join(' ')
  const [ax,ay]=coords[safeIdx]??[280,60]

  // Bottom 3 floating-icon progress cards
  const onbDone=store.onboarding.filter(r=>r.values.at(-1)==='Completed').length
  const onbTotal=Math.max(1,store.onboarding.length)
  const payApproved=store.payroll.filter(r=>r.values.at(-1)==='Approved').length
  const payTotal=Math.max(1,store.payroll.length)
  const openJobs=store.jobs.filter(r=>r.values.at(-1)==='Open').length
  const interviews=store.recruitment.filter(r=>r.values.at(-1)==='Interview').length
  const hiredCount=store.recruitment.filter(r=>['Selected','Hired','Offer'].includes(r.values.at(-1)??'')).length

  const empProject=own('projects')[0]
  const empTraining=own('training')[0]
  const empProfile=own('profile')[0]

  // Right rail items
  const approvalItems=[
    ...store.leave.filter(r=>r.values.at(-1)==='Pending').map(r=>({key:'leave',row:r,title:r.values[0],sub:`${r.values[1]} · ${r.values[2]}`,badge:r.values.at(-1)??'Pending'})),
    ...store.corrections.filter(r=>r.values.at(-1)==='Pending').map(r=>({key:'corrections',row:r,title:r.values[0],sub:`Correction · ${r.values[2]}`,badge:'Pending'})),
    ...store.timesheets.filter(r=>r.values.at(-1)==='Submitted').map(r=>({key:'timesheets',row:r,title:r.values[0],sub:`Timesheet · ${r.values[1]}`,badge:'Submitted'})),
    ...store.onboarding.filter(r=>r.values.at(-1)!=='Completed').map(r=>({key:'onboarding',row:r,title:r.values[0],sub:`Onboarding · ${r.values[6]}`,badge:r.values[6]})),
  ].slice(0,5)

  const empRequestItems=[
    ...own('leave').slice(0,2).map(r=>({key:'leave',row:r,icon:'calendar',title:r.values[1],sub:`${r.values.at(-1)} · ${r.values[2]}`})),
    ...own('payroll').slice(0,1).map(r=>({key:'payroll',row:r,icon:'wallet',title:'Payslip ready',sub:`${r.values[9]} · ${r.values[1]}`})),
    ...own('timesheets').slice(0,1).map(r=>({key:'timesheets',row:r,icon:'timer',title:'Timesheet',sub:`${r.values[1]} · ${r.values[4]}h billable`})),
    ...own('assets').slice(0,1).map(r=>({key:'assets',row:r,icon:'box',title:r.values[1],sub:`Assigned · ${r.values[0]}`})),
  ].slice(0,5)

  return <div className="grid gap-5 xl:grid-cols-[1fr_308px]">
    <div className="min-w-0 space-y-5">
      <div className="grid gap-4 lg:grid-cols-[1.68fr_1fr]">
        <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#574B9E] via-[#6658B3] to-[#7768C4] p-5 text-white shadow-[0_20px_48px_rgba(87,75,158,0.28)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-bold tracking-tight">{employee?'Weekly Hours':'Attendance Overview'}</h1>
              <p className="text-xs text-white/75">{employee?`Welcome back, ${name.split(' ')[0]}`:'Live workforce attendance & capacity'}</p>
            </div>
            {!employee?<select aria-label="Overview timeframe" value={heroRange} onChange={e=>setHeroRange(e.target.value as '6'|'10')} className="h-8 rounded-full border border-white/25 bg-white/10 px-3 text-xs font-semibold text-white outline-none">
              <option value="10" className="text-ink">Monthly</option>
              <option value="6" className="text-ink">6 Months</option>
            </select>:<span className="rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold">This Week</span>}
          </div>

          <div className="relative mt-4">
            <svg className="block h-[132px] w-full overflow-visible" viewBox="0 0 580 132" preserveAspectRatio="none" role="img" aria-label={employee?'Weekly hours trend':'Attendance rate trend'}>
              <defs>
                <linearGradient id={heroUid} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FF7A9E" stopOpacity=".42"/>
                  <stop offset="100%" stopColor="#FF7A9E" stopOpacity="0"/>
                </linearGradient>
                <linearGradient id={heroUid+'-bar'} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity=".24"/>
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity=".02"/>
                </linearGradient>
              </defs>
              <rect x={ax-14} y={ay} width="28" height={126-ay} rx="12" fill={`url(#${heroUid}-bar)`}/>
              <path d={`${heroPath} L560 128H20Z`} fill={`url(#${heroUid})`}/>
              <path d={heroPath} fill="none" stroke="#FF88AA" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke"/>
              <circle cx={ax} cy={ay} r="6.5" fill="#FFFFFF" stroke="#FF7A9E" strokeWidth="3" vectorEffect="non-scaling-stroke"/>
            </svg>
            <div style={{left:`min(calc(${(safeIdx/Math.max(1,series.length-1))*100}% - 34px), calc(100% - 92px))`}} className="pointer-events-none absolute top-0 rounded-xl bg-[#2E2759]/95 px-3 py-1.5 text-center shadow-lg">
              <div className="text-xs font-extrabold">{employee?`${series[safeIdx]}h`:`${series[safeIdx]}%`}</div>
              <div className="text-[10px] text-white/75">{employee?'Logged':'Present'}</div>
            </div>
            <div className="mt-1 flex justify-between gap-1">
              {labels.map((l,i)=><button key={l+i} onClick={()=>setActiveIdx(i)} onMouseEnter={()=>setActiveIdx(i)} className={`rounded-full px-2 py-0.5 text-[11px] font-semibold transition ${i===safeIdx?'bg-white text-violet-deep shadow-sm':'text-white/75 hover:text-white'}`}>{l}</button>)}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 items-end gap-2 text-center">
            <div className="py-2">
              <div className="text-[11px] text-white/75">{employee?'Worked':'Present Today'}</div>
              <div className="mt-0.5 text-lg font-extrabold sm:text-xl">{employee?(att?.values[4]==='—'?'0h':att?.values[4]??'0h'):`${present} / ${total}`}</div>
              <div className="text-[10px] text-white/70">{employee?'Today':'Active'}</div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/14 px-2 py-3 shadow-inner backdrop-blur-sm">
              <div className="text-[11px] text-white/80">{employee?'Leave Balance':'Total Staff'}</div>
              <div className="mt-0.5 text-xl font-extrabold sm:text-2xl">{employee?`${balance} Days`:total}</div>
              <div className="text-[10px] text-white/75">{employee?'Annual':'Directory'}</div>
            </div>
            <div className="py-2">
              <div className="text-[11px] text-white/75">{employee?'Target':'On Leave'}</div>
              <div className="mt-0.5 text-lg font-extrabold sm:text-xl">{employee?'40.0 Hr':leaveToday}</div>
              <div className="text-[10px] text-white/70">{employee?'Weekly':'Today'}</div>
            </div>
          </div>
        </section>

        <div className="grid gap-4">
          <button onClick={()=>employee?create('apply'):go('leave')} className="flex items-center gap-3.5 rounded-[22px] bg-gradient-to-br from-[#7567C0] to-[#6355AD] p-4 text-left text-white shadow-[0_14px_32px_rgba(87,75,158,0.22)] hover:brightness-105 transition">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/18"><Icon name="calendar" size={22}/></span>
            <div className="min-w-0 flex-1">
              <div className="text-base font-bold">{employee?'Apply Leave':'Leave Requests'}</div>
              <div className="text-xs text-white/80">{employee?`${balance} annual days left`:`${pending('leave')} pending approval`}</div>
            </div>
            <Icon name="chevron" size={18} className="text-white/80"/>
          </button>

          <button onClick={()=>employee?clock():go('payroll')} className="relative flex flex-col justify-between overflow-hidden rounded-[22px] bg-gradient-to-br from-[#FF7A9E] to-[#F45B89] p-5 text-left text-white shadow-[0_16px_36px_rgba(244,91,137,0.32)] hover:brightness-105 disabled:opacity-80 transition">
            <svg aria-hidden="true" viewBox="0 0 260 120" className="pointer-events-none absolute right-0 bottom-0 h-full w-full opacity-20">
              <path d="M0 90 C60 60 130 110 260 40 L260 120 L0 120 Z" fill="#FFFFFF"/>
            </svg>
            <div className="relative flex items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white/22"><Icon name={employee?'clock':'wallet'} size={21}/></span>
              <span className="text-base font-bold">{employee?(done?'Checked Out':checked?'Check Out':'Quick Check-In'):'Monthly Payroll'}</span>
            </div>
            <div className="relative mt-5 flex items-end justify-between gap-2">
              <div>
                <div className="text-2xl font-extrabold tracking-tight">{employee?(checked?att?.values[2]:done?att?.values[3]:'Tap to clock'):money(payrollTotal)}</div>
                <div className="text-xs text-white/85">{employee?(done?'Tap to refresh status':'Face & Passkey'):monthName}</div>
              </div>
              <span className="grid size-9 shrink-0 place-items-center rounded-full border border-white/60 bg-white/15"><Icon name="chevron" size={17}/></span>
            </div>
          </button>
        </div>
      </div>

      <section className="grid gap-5 pt-2 sm:grid-cols-3">
        {employee?<>
          <FloatingCard icon="folder" title={empProject?empProject.values[0]:'Assigned Projects'} subtitle={empProject?`${empProject.values[1]} · ${empProject.values[2]}`:`${own('projects').length} active`} percent={empProject?parseFloat(empProject.values[5])||0:0} footerLeft={empProject?`Due ${empProject.values[4]}`:'No project due'} footerRight={empProject?empProject.values[6]:'None'} tone="mint" onClick={()=>go('myprojects')}/>
          <FloatingCard icon="book" title={empTraining?empTraining.values[1]:'Training & Skills'} subtitle={empTraining?empTraining.values[2]:'Certifications'} percent={empTraining?parseFloat(empTraining.values[4])||0:100} footerLeft={empTraining?empTraining.values[3]:'Up to date'} footerRight={empTraining?empTraining.values[5]:'Ready'} onClick={()=>go('mytraining')}/>
          <FloatingCard icon="file" title="My Profile" subtitle="Onboarding & documents" percent={empProfile?100:75} footerLeft="View details" footerRight={empProfile?'Completed':'In progress'} tone="mint" onClick={()=>go('profile')}/>
        </>:<>
          <FloatingCard icon="userPlus" title="Onboarding" subtitle={`${store.onboarding.length} active joiners`} percent={(onbDone/onbTotal)*100} footerLeft={`${onbDone} / ${store.onboarding.length} completed`} footerRight={`${store.onboarding.length-onbDone} pending`} onClick={()=>go('onboarding')}/>
          <FloatingCard icon="wallet" title="Payroll Run" subtitle={`${monthName} cycle`} percent={(payApproved/payTotal)*100} footerLeft={`${payApproved} / ${store.payroll.length} approved`} footerRight={`${store.payroll.length-payApproved} pending`} onClick={()=>go('payroll')}/>
          <FloatingCard icon="briefcase" title="Recruitment" subtitle={`${openJobs} open positions`} percent={(hiredCount/Math.max(1,store.recruitment.length))*100} footerLeft={`${store.recruitment.length} candidates`} footerRight={`${interviews} interviews`} onClick={()=>go('recruitment')}/>
        </>}
      </section>
    </div>

    <aside className={`${card} flex flex-col justify-between gap-5 p-5`}>
      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-bold text-navy"><Icon name={employee?'file':'users'} size={17} className="text-royal"/>{employee?'My Requests':'Team Activity'}</h2>
          <button onClick={()=>go(employee?'apply':'leave')} className="text-xs font-bold text-royal hover:underline">View All</button>
        </div>

        <div className="mt-4 grid grid-cols-2 rounded-full bg-[#F3F4FA] p-1 dark:bg-[#141628]">
          <button onClick={()=>setRailTab('primary')} className={`rounded-full py-1.5 text-xs font-bold transition ${railTab==='primary'?'bg-gradient-to-r from-[#7263BD] to-[#574B9E] text-white shadow-sm':'text-muted hover:text-ink'}`}>{employee?'Recent':'Approvals'}</button>
          <button onClick={()=>setRailTab('secondary')} className={`rounded-full py-1.5 text-xs font-bold transition ${railTab==='secondary'?'bg-gradient-to-r from-[#7263BD] to-[#574B9E] text-white shadow-sm':'text-muted hover:text-ink'}`}>{employee?'Notices':'Directory'}</button>
        </div>

        <div className="mt-4 space-y-2.5">
          {railTab==='secondary'?(
            employee?store.notices.slice(0,5).map(n=><button key={n.id} onClick={()=>details('notices',n)} className="flex w-full items-center gap-3 rounded-2xl p-2 text-left hover:bg-[#F5F6FB] dark:hover:bg-[#242642] transition">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#EFEBFB] text-royal dark:bg-[#2A2850]"><Icon name="bell" size={16}/></span>
              <div className="min-w-0 flex-1"><div className="truncate text-xs font-bold text-ink">{n.values[0]}</div><div className="truncate text-[11px] text-muted">{n.values[1]} · {n.values[2]}</div></div>
              <Badge value={n.values[3]}/>
            </button>):people.slice(0,5).map((p,i)=><button key={p.id} onClick={()=>details('people',p)} className="flex w-full items-center gap-3 rounded-2xl p-2 text-left hover:bg-[#F5F6FB] dark:hover:bg-[#242642] transition">
              <Avatar name={p.values[1]} index={i} photo={p.onboarding?.photo}/>
              <div className="min-w-0 flex-1"><div className="truncate text-xs font-bold text-ink">{p.values[1]}</div><div className="truncate text-[11px] text-muted">{p.values[3]}</div></div>
              <Badge value={p.values[4]}/>
            </button>)
          ):employee?(
            empRequestItems.map(item=><button key={item.row.id} onClick={()=>details(item.key,item.row)} className="flex w-full items-center gap-3 rounded-2xl p-2 text-left hover:bg-[#F5F6FB] dark:hover:bg-[#242642] transition">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#EFEBFB] text-royal dark:bg-[#2A2850]"><Icon name={item.icon} size={16}/></span>
              <div className="min-w-0 flex-1"><div className="truncate text-xs font-bold text-ink">{item.title}</div><div className="truncate text-[11px] text-muted">{item.sub}</div></div>
              <Icon name="chevron" size={15} className="text-muted"/>
            </button>)
          ):(
            approvalItems.length?approvalItems.map((item,i)=><button key={item.row.id} onClick={()=>details(item.key,item.row)} className="flex w-full items-center gap-3 rounded-2xl p-2 text-left hover:bg-[#F5F6FB] dark:hover:bg-[#242642] transition">
              <Avatar name={item.title} index={i}/>
              <div className="min-w-0 flex-1"><div className="truncate text-xs font-bold text-ink">{item.title}</div><div className="truncate text-[11px] text-muted">{item.sub}</div></div>
              <Icon name="mail" size={15} className="text-muted"/>
            </button>):<p className="py-4 text-center text-xs text-muted">All pending approvals are clear.</p>
          )}
        </div>
      </div>

      <div>
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-navy"><Icon name="pin" size={16} className="text-royal"/>{employee?'Shift & Office':'Office Presence'}</h3>
          <button onClick={()=>go(employee?'myattendance':'attendance')} className="text-xs font-bold text-royal hover:underline">View</button>
        </div>
        <button onClick={()=>go(employee?'myattendance':'attendance')} className="relative block h-32 w-full overflow-hidden rounded-[20px] border border-[#ECEEF7] bg-[#F2F4FA] text-left hover:border-[#C9C2EC] transition dark:border-line dark:bg-[#141628]">
          <svg aria-hidden="true" viewBox="0 0 280 120" className="h-full w-full">
            <path d="M-10 30 L290 65 M40 -10 L110 130 M180 -10 L145 130 M-10 95 L290 45" stroke="currentColor" strokeOpacity="0.14" strokeWidth="8" fill="none"/>
            <path d="M10 10 L270 110" stroke="currentColor" strokeOpacity="0.08" strokeWidth="3" fill="none"/>
          </svg>
          <span className="absolute top-6 left-10 grid size-7 place-items-center rounded-full bg-white text-[10px] font-bold text-violet-deep shadow-md dark:bg-[#1B1D33] dark:text-[#C5BAFF]">{present}</span>
          <span className="absolute top-7 right-10 grid size-8 place-items-center rounded-full bg-gradient-to-br from-[#FF7A9E] to-[#F45B89] text-white shadow-md"><Icon name="pin" size={15}/></span>
          <span className="absolute bottom-2.5 left-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-navy shadow-sm dark:bg-[#1B1D33]/95">
            {employee?'General · 09:00–18:00':`${present} present · ${leaveToday} on leave`}
          </span>
        </button>
      </div>
    </aside>
  </div>
}
