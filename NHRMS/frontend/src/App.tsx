import CheckIn from './CheckIn'
import {refreshWorkspace,submitClock} from './api'
import CompanyProfile from './CompanyProfile'
import {workspace,persist,logout} from './api'
import {useEffect,useState,useRef} from 'react'
import OnboardingDialog,{ProfileInfo} from './OnboardingDialog'
import {saveOnboarding,syncCandidate,initialDetails,nextEmployeeNumber} from './onboarding'
import Authentication,{type Session} from './Authentication'
import Dashboard from './Dashboard'
import ModuleScreen,{type OpenModal} from './ModuleScreen'
import Workflows,{type Modal} from './Workflows'
import {aliases,companies,dateAt,modules,nav,roles,seed,uid,type NavLink,type Company,type Entry,type Store} from './hrms'
import {Avatar,Badge,Brand,Dialog,Icon,ThemeSwitch,card,ghost,input,primary,secondary,useTheme} from './ui'

const sessionKey='peopleos-demo-session'
const viewKey='nhrms-current-view'
function getSession():Session|null{try{const s=JSON.parse(sessionStorage.getItem(sessionKey)??'null') as Session|null;return s&&Object.hasOwn(roles,s.role)&&Object.hasOwn(companies,s.company)?s:null}catch{return null}}
function getInitialView(){try{return window.location.hash.slice(1)||sessionStorage.getItem(viewKey)||'dashboard'}catch{return 'dashboard'}}

export default function App() {
  const [session,setSession]=useState<Session|null>(getSession),[data,setData]=useState<Record<Company,Store>>(()=>({NOVARA:seed('NOVARA'),INFINIT:seed('INFINIT')}))
  const [checkout,setCheckout]=useState<Entry|null>(null)
  const [verifyCheckout,setVerifyCheckout]=useState(false)
  const [checkIn,setCheckIn]=useState(false)
  const [boardingOpen,setBoardingOpen]=useState(false)
  const [view,setView]=useState(getInitialView),[small,setSmall]=useState(true),[mobile,setMobile]=useState(false),[popover,setPopover]=useState<'bell'|'profile'|'search'|null>(null),[q,setQ]=useState('')
  const [modal,setModal]=useState<Modal|null>(null),[exit,setExit]=useState(false),[toast,setToast]=useState(''),[files,setFiles]=useState<Record<string,File>>({})
  const [ready,setReady]=useState(false)
  const [theme,setTheme]=useTheme()
  useEffect(()=>{document.title='ANZEN NID · People workspace';document.documentElement.lang='en'},[])
  useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(''),4200);return()=>clearTimeout(t)},[toast])
  useEffect(()=>{const listener=(e:KeyboardEvent)=>{if(e.key==='Escape'){setPopover(null);setMobile(false)}};window.addEventListener('keydown',listener);return()=>window.removeEventListener('keydown',listener)},[])
  const current=useRef<Store|null>(null)
  useEffect(()=>{
    if(!session){setReady(true);return}
    let cancelled=false
    workspace().then(store=>{
      if(cancelled)return
      current.current=store
      setData(old=>({...old,[session.company]:store}))
      setFiles(Object.fromEntries(store.documents.filter(r=>r.resume).map(r=>[r.id,r.resume!])))
      setReady(true)
    }).catch(()=>{if(!cancelled){sessionStorage.removeItem(sessionKey);setSession(null);setReady(true)}})
    return ()=>{cancelled=true}
  },[session])
  const refreshBusy=useRef(false)
  async function refreshCheckout(manual:boolean){
    if(!ready||!session||session.role==='owner'||refreshBusy.current)return
    const before=current.current
    const hrName=before?.people.find(p=>p.id==='people-4')?.values[1]
    const punch=before?.attendance.find(a=>a.values[1]===dateAt()&&(session.role==='employee'||a.values[0]===hrName))
    if(!punch||!punch.values[3]||punch.values[3]==='—')return
    refreshBusy.current=true
    try{
      const latest=await refreshWorkspace(()=>current.current===before)
      if(!latest)return
      const updated=latest.attendance.find(a=>a.id===punch.id)
      current.current=latest
      setData(old=>({...old,[session.company]:latest}))
      if(updated?.values[3]==='—'&&updated.values[2]!=='—')setToast('Check-out removed. You can check out again.')
      else if(manual)setToast(updated?.values[3]&&updated.values[3]!=='—'?'Checked out at '+updated.values[3]:'Attendance refreshed.')
    }catch{if(manual)setToast('Could not refresh attendance. Try again.')}
    finally{refreshBusy.current=false}
  }
  useEffect(()=>{
    if(!ready||!session||session.role==='owner')return
    const refresh=()=>{if(!document.hidden)void refreshCheckout(false)}
    window.addEventListener('focus',refresh)
    document.addEventListener('visibilitychange',refresh)
    return ()=>{window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh)}
  },[ready,session])
  const notify=(s:string)=>setToast(s)
  const login=(s:Session)=>{setReady(false);if(s.remember)sessionStorage.setItem(sessionKey,JSON.stringify(s));else sessionStorage.removeItem(sessionKey);sessionStorage.setItem(viewKey,'dashboard');window.history.replaceState(null,'','#dashboard');setSession(s);setView('dashboard');setPopover(null);setQ('');window.scrollTo(0,0)}
  async function signOut(){await logout();setBoardingOpen(false);sessionStorage.removeItem(sessionKey);sessionStorage.removeItem(viewKey);window.history.replaceState(null,'',window.location.pathname);setExit(false);setSession(null);setView('dashboard');setPopover(null);setMobile(false);setQ('');setToast('');window.scrollTo(0,0)}
  if(!ready)return <p className="p-8 text-muted">Loading workspace…</p>
  if(!session)return <Authentication onLogin={login}/>
  const {role,company}=session,store=data[company],roleInfo=roles[role],employee=role==='employee',companyName=store.settings[0]?.values[0]??companies[company].name
  const assigned=session.onboardingId?store.onboarding.find(r=>r.id===session.onboardingId&&r.onboarding?.requested):undefined
  if(session.onboardingId&&!assigned)return <button className={secondary} onClick={signOut}>Sign in again</button>
  const personId=company==='NOVARA'?'EMP-1042':'INF-1042'
  const personal=assigned?store.people.find(e=>e.onboardingId===assigned.id):employee?store.people.find(e=>e.values[0]===personId):role==='hr'?store.people.find(e=>e.id==='people-4'):undefined
  const name=personal?.values[1]??assigned?.values[0]??(company==='NOVARA'?roleInfo.person:'Vivek Anand')
  const profileId='profile:'+role
  const myProfile:Entry=assigned??store.onboarding.find(r=>r.id===personal?.onboardingId)??store.profiles.find(r=>r.id===profileId)??{
    id:profileId,values:[name,personal?.values[2]??'Management','','','','','Active'],
    onboarding:{...initialDetails(),email:name.toLowerCase().replaceAll(' ','.')+'@example.com',designation:personal?.values[3]??roleInfo.title,employeeNumber:personal?.values[0]??roleInfo.id}
  }
  const displayName=role==="owner"?companyName:myProfile.onboarding?.displayName?.trim()||name
  const pending=!!assigned&&!assigned.onboarding?.issued
  const group=nav[role],links=group.flatMap(([,items])=>items.flatMap(item=>Array.isArray(item)?[item]:item.children)),navKeys=links.map(([id])=>id)
  const dashboardLinks=employee?['myprojects','support']:role==='owner'?['reports','settings']:[]
  const activeView=(view==='dashboard'||view==='profile'||view==='notices'||navKeys.includes(view)||dashboardLinks.includes(view))?view:'dashboard'
  const title=activeView==='dashboard'?(employee?'My Dashboard':'Dashboard'):links.find(([key])=>key===activeView)?.[1]??modules[aliases[activeView]??activeView]?.title??'Dashboard'
  const projectNames=new Set(store.allocation.filter(r=>r.values[1]===name&&r.values.at(-1)==='Active').map(r=>r.values[0]))
  const rowsFor=(key:string):Entry[]=>{
    if(key==='profile')return personal?[personal]:[]
    if(key==='settings')return store.settings.map(r=>({...r,values:r.values.map((v,i)=>i===4?String(store.accounts.filter(a=>a.values.at(-1)==='Active').length):i===5?String(store.people.length):v)}))
    const rows=store[key]??[]
    if(!employee)return rows
    if(key==='projects')return rows.filter(r=>projectNames.has(r.values[0]))
    if(key==='allocation')return rows.filter(r=>r.values[1]===name)
    if(key==='documents')return rows.filter(r=>r.values[2]===name||r.values[3]==='Company-wide')
    if(key==='assets')return rows.filter(r=>r.values[2]===name)
    if(['holidays','notices'].includes(key))return rows.filter(r=>key!=='notices'||!r.person||r.person===name)
    if(['attendance','corrections','remote','leave','payroll','performance','training','timesheets','exit','support'].includes(key))return rows.filter(r=>r.values[0]===name&&(key!=='payroll'||r.values.at(-1)==='Approved'))
    return []
  }
  const unread=rowsFor('notices').filter(r=>r.values.at(-1)==='Unread').length
  const update=(fn:(s:Store)=>Store)=>{
    const before=current.current!
    const after=fn(before)
    current.current=after
    setData(x=>({...x,[company]:after}))
    return persist(before,after).catch((err)=>{
      current.current=before
      setData(x=>({...x,[company]:before}))
      window.alert(`Changes were not saved: ${err instanceof Error?err.message:'Reload the workspace and retry.'}`)
      throw err
    })
  }
  const go=(key:string)=>{if(key!=='profile'&&!navKeys.includes(key)&&!dashboardLinks.includes(key)&&key!=='notices')return;if(key==='onboarding'||key==='exit')setBoardingOpen(true);try{sessionStorage.setItem(viewKey,key);window.history.replaceState(null,'','#'+key)}catch{}setView(key);setMobile(false);setPopover(null);setQ('');window.scrollTo(0,0)}
  const employeeCreates=['leave','timesheets','exit','support','corrections','remote']
  const employeeViews=['profile','attendance','corrections','remote','leave','timesheets','projects','payroll','documents','assets','performance','training','holidays','notices','support','exit']
  const open:OpenModal=(mode,k,row,action)=>{
    if(!modules[k])return
    if(employee&&(!employeeViews.includes(k)||(mode==='create'&&!employeeCreates.includes(k))||(mode==='create'&&k==='exit'&&rowsFor('exit').some(r=>['Approved','Completed'].includes(r.values.at(-1)??'')))||(mode==='edit'&&!['profile','timesheets','exit'].includes(k))||(row&&!rowsFor(k).some(r=>r.id===row.id))))return
    if(role==='hr'&&['settings','accounts'].includes(k))return
    setPopover(null);setModal({mode,k,row,action})
  }
  const notice=(title:string,category:string,recipient?:string):Entry=>({id:uid(),values:[title,category,'Just now','Unread'],date:dateAt(),person:recipient})
  function save(k:string,values:string[],row?:Entry,file?:File):string|undefined{

    const loginEmail=k==='people'?values.pop()?.trim().toLowerCase():undefined
    if(loginEmail&&row){
      if(store.people.some(p=>p.id!==row.id&&p.email?.toLowerCase()===loginEmail)||store.onboarding.some(r=>r.id!==row.onboardingId&&r.onboarding?.personKey!==row.id&&r.values[0]!==row.values[1]&&r.onboarding?.requested&&r.onboarding.email.toLowerCase()===loginEmail))return 'This email already belongs to another employee.'
    }
    if(k==='people'&&!row){values[0]=nextEmployeeNumber(store,company)}
    if(k==='people'&&row&&row.values[0]!==values[0]&&store.people.some(p=>p.values[0]===values[0]))return 'This employee ID is already in use.'
    if(k==='people'&&row&&row.values[0]===personId&&values[0]!==personId)return 'Keep the demo employee ID unchanged so the Employee portal can find this profile.'
    if(k==='leave'&&!row&&store.leave.some(r=>r.values[0]===values[0]&&['Pending','Approved'].includes(r.values.at(-1)??'')&&r.values[2]<=values[3]&&r.values[3]>=values[2]))return 'An existing leave request overlaps these dates.'
    if(k==='allocation'&&!row&&store.allocation.some(a=>a.values[0]===values[0]&&a.values[1]===values[1]&&a.values.at(-1)==='Active'))return 'This employee is already assigned to that project.'
    if(k==='accounts'&&store.accounts.some(a=>a.id!==row?.id&&a.values[1].toLowerCase()===values[1].toLowerCase()))return 'This email already has an HR account.'
    if(k==='payroll'&&!row&&store.payroll.some(p=>p.values[0]===values[0]&&p.values[1]===values[1]))return 'Payroll already exists for this employee and period. Edit the existing record or enter a different period.'
    if(k==='attendance'&&!row&&store.attendance.some(a=>a.values[0]===values[0]&&a.values[1]===values[1]))return 'An attendance record already exists for this employee and date.'
    if(file&&file.size>10*1024*1024)return 'Select a file smaller than 10 MB.'
    const id=row?.id??uid(),record:Entry={...row,id,values,date:row?.date??dateAt(),person:row?.person}
    if(k==='recruitment')record.resume=file??row?.resume
    else if(file){record.resume=file;setFiles(prev=>({...prev,[id]:file}))}
    update(s=>{
      let next={...s,[k]:row?s[k].map(r=>r.id===id?record:r):[record,...s[k]]}
      if(k==='recruitment')return syncCandidate(next,record)
      if(k==='people'&&row){
        const previous=s.onboarding.find(r=>r.id===row.onboardingId||r.onboarding?.personKey===row.id||(!row.onboardingId&&!r.onboarding?.candidate&&r.values[0]===row.values[1]))
        const joinId=previous?.id??row.onboardingId??uid()
        const email=loginEmail??row.email??previous?.onboarding?.email??''
        const info={...initialDetails(),...previous?.onboarding,...row.onboarding,email,requested:!!email&&(!!loginEmail||previous?.onboarding?.requested||row.onboarding?.requested||true),personKey:row.id,employeeNumber:values[0],designation:values[3]}
        record.email=email
        record.onboardingId=joinId
        record.onboarding=info
        const join={id:joinId,date:previous?.date??dateAt(),values:[values[1],values[2],...(previous?.values.slice(2)??['Verified','Done','Done','100%','Completed'])],onboarding:info}
        next.onboarding=[join,...s.onboarding.filter(r=>r.id!==joinId)]
      }
      if(k==='people'&&row&&values[1]!==row.values[1])next=Object.fromEntries(Object.entries(next).map(([key,entries])=>[key,key==='people'?entries:entries.map(e=>({...e,person:e.person===row.values[1]?values[1]:e.person,values:e.values.map(v=>v===row.values[1]?values[1]:v)}))]))
      if(k==='projects'&&row&&values[0]!==row.values[0])for(const key of ['allocation','timesheets'])next[key]=next[key].map(r=>({...r,values:r.values.map(v=>v===row.values[0]?values[0]:v)}))
      if(k==='leave'&&!row)next.notices=[notice(`${values[1]} request submitted by ${values[0]}`,'Leave',values[0]),...next.notices]
      if(k==='allocation'&&!row)next.notices=[notice(`You were assigned to ${values[0]}`,'Projects',values[1]),...next.notices]
      return next
    })
    notify(k==='recruitment'&&['Selected','Hired'].includes(values.at(-1)??'')?'Candidate details available in Onboarding.':row?'Changes saved.':k==='leave'?'Leave request submitted.':k==='timesheets'?'Timesheet draft saved.':k==='people'?'Employee added to the directory.':'Record created.')
    return undefined
  }
  function change(k:string,row:Entry,action:string){
    if(!employee&&k==='attendance'&&['Revoke check-in','Revoke check-out'].includes(action)){
      const clearIn=action==='Revoke check-in'
      update(s=>({...s,attendance:s.attendance.map(a=>{
        if(a.id!==row.id)return a
        const values=[...a.values]
        values[3]=values[4]='—'
        if(clearIn){
          values[2]='—'
          if(values[5]!=='On leave')values[5]='Not checked in'
        }
        return {...a,values,verification:clearIn?undefined:a.verification}
      })})).then(()=>notify(clearIn?'Check-in revoked.':'Check-out removed. The original check-in was kept.')).catch(()=>{})
      return
    }
    if(k==='exit'&&action==='Mark assets submitted'){
      const val=[...row.values];val[4]='Submitted'
      update(s=>({...s,exit:s.exit.map(e=>e.id===row.id?{...e,values:val}:e)}))
      notify('Assets marked as submitted.')
      return
    }
    const mapped:Record<string,string>={'Select candidate':'Selected',Approve:'Approved','Accept the Resignation':'Approved',Reject:'Rejected','Relieve employee':'Completed','Submit timesheet':'Submitted',Deactivate:'Inactive','Mark as read':'Read',Verify:'Verified','Move to screening':'Screening','Schedule interview':'Interview','Move to offer':'Offer','Convert to employee':'Hired','Request return':'Return requested','Report repair':'Repair','Mark submitted':'Submitted',Accept:'Returned',Decline:'Assigned','Not returned':'Assigned','Return asset':'Returned',Returned:'Returned'}
    if(!mapped[action])return
    const val=[...row.values];val[modules[k].fields.indexOf('Status')]=mapped[action]
    if(k==='recruitment'&&action==='Schedule interview'&&!/^\d{4}-/.test(val[2]))val[2]=dateAt(3)
    const assetOwner=k==='assets'?row.values[2]:''
    if(k==='assets'&&(action==='Accept'||action==='Return asset'||action==='Returned')){val[2]='Unassigned';val[4]=dateAt()}
    update(s=>{const next={...s,[k]:s[k].map(e=>e.id===row.id?{...e,values:val}:e)}
      if(k==='assets'&&assetOwner&&assetOwner!=='Unassigned'&&action!=='Report repair'){
        const remaining=next.assets.filter(a=>a.values[2]===assetOwner&&a.values[6]!=='Returned')
        const exitStatus=action==='Request return'?'Return requested':(action==='Decline'||action==='Not returned')?'Assigned':remaining.length===0?'Returned':'Assigned'
        next.exit=next.exit.map(ex=>ex.values[0]===assetOwner&&['Pending','In progress'].includes(ex.values[6])?{...ex,values:[ex.values[0],ex.values[1],ex.values[2],ex.values[3],exitStatus,exitStatus==='Returned'?dateAt():ex.values[5],ex.values[6]]}:ex)
      }
      if(k==='exit'&&['Approve','Accept the Resignation','Relieve employee'].includes(action)){
        next.assets=next.assets.map(a=>a.values[2]===row.values[0]?{...a,values:[a.values[0],a.values[1],'Unassigned',a.values[3],dateAt(),a.values[5],'Available']}:a)
      }
      if(k==='leave'&&['Approve','Reject'].includes(action)){
        if(val[2]<=dateAt()&&val[3]>=dateAt()&&action==='Approve'){next.attendance=s.attendance.map(e=>e.values[0]===val[0]&&e.values[1]===dateAt()?{...e,values:[...e.values.slice(0,-1),'On leave']}:e);next.people=s.people.map(e=>e.values[1]===val[0]&&e.values.at(-1)!=='Inactive'?{...e,values:[...e.values.slice(0,-1),'On leave']}:e)}
        next.notices=[notice(`Your ${val[1].toLowerCase()} request was ${mapped[action].toLowerCase()}`,'Leave',val[0]),...s.notices]
      }
      if(k==='recruitment')return syncCandidate(next,{...row,values:val})
      if(k==='timesheets'&&action==='Submit timesheet')next.notices=[notice(`Timesheet submitted for ${val[1]}`,'Timesheets',val[0]),...s.notices]
      if(k==='payroll'&&action==='Approve')next.notices=[notice('Your monthly payslip is ready','Payroll',val[0]),...s.notices]
      return next
    });notify(action==='Select candidate'?'Candidate selected and added to onboarding.':action==='Convert to employee'?'Candidate added to onboarding. Complete onboarding to add them to Employee.':`${mapped[action]}.`)
  }
  async function commitClock(data:object){
    const {time,store:updated}=await submitClock(data)
    current.current=updated
    setData(previous=>({...previous,[company]:updated}))
    setCheckIn(false)
    setVerifyCheckout(false)
    setCheckout(null)
    const isOut=('action' in data&&data.action==='checkout')||('method' in data&&data.method==='checkout')
    notify((isOut?'Checked out at ':'Checked in at ')+time)
  }
  const myPunch=store.attendance.find(r=>r.values[0]===name&&r.values[1]===dateAt())
  const hrClock=role==='hr'&&personal&&personal.values[4]!=='Inactive'&&['dashboard','attendance'].includes(activeView)
  function clock(){
    const current=myPunch,checked=current&&current.values[2]!=='—'
    if(current?.values[3]&&current.values[3]!=='—'){void refreshCheckout(true);return}
    if(current?.values.at(-1)==='On leave'){notify('You have approved leave today and cannot check in.');return}
    if(!checked)setCheckIn(true)
    else {setVerifyCheckout(false);setCheckout(current)}
  }
  function markAll(){const ids=new Set(rowsFor('notices').map(r=>r.id));update(s=>({...s,notices:s.notices.map(r=>ids.has(r.id)?{...r,values:[...r.values.slice(0,-1),'Read']}:r)}));notify('Notifications marked as read.')}
  const navIcon=(key:string)=>key==='dashboard'?'home':modules[aliases[key]??key]?.icon??'grid'
  const navClass=(active:boolean)=>`flex min-h-11 w-full items-center gap-3 rounded-[15px] px-2.5 text-left text-sm font-semibold transition ${small?'lg:mx-auto lg:size-11 lg:justify-center lg:px-0':''} ${active?'bg-white text-violet-deep shadow-[0_8px_18px_rgba(34,26,80,0.22)]':'text-white/80 hover:bg-white/15 hover:text-white'}`
  const navLink=([id,label]:NavLink)=>(
    <button key={id} onClick={()=>go(id)} title={small?label:undefined} aria-current={activeView===id?'page':undefined} className={navClass(activeView===id)}>
      <Icon name={navIcon(id)} size={19}/>
      <span className={small?'lg:sr-only':''}>{label}</span>
    </button>
  )
  const search=q.trim().toLowerCase()
  const searchLinks=search?links.filter(([key,label])=>(label??modules[key]?.title??'').toLowerCase().includes(search)).slice(0,5):[]
  const searchEntries=search?[...new Set(links.map(([key])=>aliases[key]??key))].filter(key=>['people','projects','documents','notices','support'].includes(key)).flatMap(key=>rowsFor(key).filter(r=>r.values.slice(0,3).join(' ').toLowerCase().includes(search)).map(row=>({key,row}))).slice(0,6):[]
  const present=store.attendance.filter(r=>r.values[1]===dateAt()&&['Present','Late','Half day'].includes(r.values.at(-1)??'')).length
  const profilePage=<div className="mx-auto grid max-w-5xl gap-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl font-bold text-navy">My Profile</h1>
      {pending&&<button className={secondary} onClick={signOut}>Log out</button>}
    </div>
    {pending&&<p className="rounded-2xl bg-[#EFEBFB] p-4 text-violet-deep">{assigned?.onboarding?.submitted?'Your details are with HR for review. Your employee workspace opens after onboarding is complete.':'Complete your personal details so HR can finish onboarding.'}</p>}
    <section className={card+' min-w-0 p-5'}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Avatar name={displayName} size="lg" photo={myProfile.onboarding?.photo}/>
        <div className="min-w-0 flex-1 break-words"><h2 className="text-xl font-bold">{displayName}</h2><p className="text-muted">{companyName} · {roleInfo.title}</p></div>
        <button className={primary} onClick={()=>{setPopover(null);setModal({mode:'edit',k:'profile',row:myProfile})}}><Icon name="edit" size={16}/>{pending&&!assigned?.onboarding?.submitted?'Complete personal details':'Edit profile'}</button>
      </div>
      
    </section>
    <ProfileInfo page entry={myProfile} companyName={companyName} settings={store.settings[0]}/>
  </div>
  const profileDialog=modal?.k==='profile'&&<OnboardingDialog key={myProfile.id} row={myProfile} mode="self"
    company={company} store={store} companyName={companyName} close={()=>setModal(null)}
    onSave={async (entry,docs=[])=>{await update(s=>{const next=saveOnboarding(s,company,entry);return docs.length?{...next,documents:[...docs,...next.documents]}:next});if(docs.length)setFiles(prev=>({...prev,...Object.fromEntries(docs.filter(d=>d.resume).map(d=>[d.id,d.resume!]))}));setModal(null);notify(entry.values[6]==='Awaiting details'?'Draft saved.':'Profile saved.')}}
    edit={()=>{}} onDiscard={()=>{}}/>
  if(!pending&&(activeView==='profile'||(role==='owner'&&activeView==='settings')))return (
    <main tabIndex={0} className="profile-page h-dvh w-full overflow-x-hidden overflow-y-auto overscroll-y-contain bg-[#F8F9FD] p-4 sm:p-6 dark:bg-[#111221]">
      <div className="mx-auto max-w-5xl">
        <button className={secondary+' mb-5'} onClick={()=>go('dashboard')}>
          <span aria-hidden="true">←</span> Back to dashboard
        </button>
        {toast&&<p role="status" className="mb-3 text-navy">{toast}</p>}
        {role==='owner'?<CompanyProfile row={store.settings[0]} save={async row=>{await update(s=>({...s,settings:[row]}));notify('Company profile updated.')}}/>:profilePage}
        {profileDialog}
      </div>
    </main>
  )
  if(pending)return <main tabIndex={0} className="profile-page h-dvh w-full overflow-x-hidden overflow-y-auto overscroll-y-contain bg-[#F8F9FD] p-4 sm:p-6 dark:bg-[#111221]"><div className="mx-auto max-w-5xl rounded-[28px] bg-white p-6 shadow-xl dark:bg-[#1B1D33]">{profilePage}{profileDialog}{toast&&<p role="status" className="mt-3 text-center">{toast}</p>}</div></main>
  return <div className="min-h-dvh w-full overflow-x-hidden bg-[#F8F9FD] lg:h-dvh lg:overflow-hidden dark:bg-[#111221]">
    <div className="relative flex min-h-dvh w-full overflow-x-hidden bg-[#F8F9FD] lg:h-dvh lg:overflow-hidden dark:bg-[#111221]">
      {mobile&&<button aria-label="Close navigation overlay" className="fixed inset-0 z-40 bg-navy/40 backdrop-blur-[2px] lg:hidden" onClick={()=>setMobile(false)}/>}
      <aside id="workspace-nav" className={`fixed inset-y-3 left-3 z-50 flex w-[240px] flex-col rounded-[28px] bg-gradient-to-b from-[#6C5EB8] via-[#6254AE] to-[#56489E] text-white shadow-[0_20px_48px_rgba(87,75,158,0.32)] transition-all lg:static lg:my-3 lg:ml-3 lg:shrink-0 ${mobile?'translate-x-0':'max-lg:invisible max-lg:-translate-x-[120%]'} ${small?'lg:w-[72px]':'lg:w-[236px]'}`}>
        <div className={`flex min-h-[68px] items-center border-b border-white/15 ${small?'px-4 lg:justify-center lg:px-0':'px-5'}`}>
          <div className={small?'lg:hidden':''}><Brand light/></div>
          {small&&<div className="hidden lg:block"><Brand light compact/></div>}
          <button className="ml-auto grid size-10 place-items-center rounded-xl hover:bg-white/15 lg:hidden" aria-label="Close navigation" onClick={()=>setMobile(false)}><Icon name="x"/></button>
        </div>
        {!small&&<div className="mx-3 mt-3 flex min-h-12 items-center gap-2.5 rounded-2xl border border-white/15 bg-white/10 px-2.5"><span className="grid size-8 shrink-0 place-items-center rounded-xl bg-white font-bold text-violet-deep">{companyName[0]}</span><div className="min-w-0"><div className="truncate text-xs font-bold" title={companyName}>{companyName}</div><div className="text-[11px] text-white/75">{roleInfo.title}</div></div></div>}
        <nav aria-label="Workspace navigation" className="min-h-0 flex-1 space-y-2 overflow-y-auto px-2.5 py-3 [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.25)_transparent]">
          {group.map(([label,items])=><div className="space-y-1 pt-1" key={label}>
            <div className={`px-3 py-1 text-[10px] font-bold tracking-[.12em] text-white/60 ${small?'lg:sr-only':''}`}>{label}</div>
            {items.map(item=>{
              if(Array.isArray(item))return navLink(item)
              const active=item.children.some(([id])=>id===view)
              return <div key={item.label} className="space-y-1">
                <button className={navClass(active&&!boardingOpen)} aria-expanded={boardingOpen} aria-controls="boarding-links"
                  title={small?item.label:undefined} onClick={()=>setBoardingOpen(!boardingOpen)}>
                  <Icon name="userPlus" size={19} className="shrink-0"/>
                  <span className={small?'lg:sr-only':''}>{item.label}</span>
                  <Icon name="down" size={14} className={`ml-auto shrink-0 ${small?'lg:hidden':''} ${boardingOpen?'rotate-180':''}`}/>
                </button>
                <div id="boarding-links" hidden={!boardingOpen} className={`space-y-1 ${small?'lg:pl-0':'ml-4 border-l border-white/20 pl-2'}`}>
                  {item.children.map(navLink)}
                </div>
              </div>
            })}
          </div>)}
        </nav>
        <div className="border-t border-white/15 p-2.5">
          <button className={`flex min-h-11 w-full items-center gap-3 rounded-[15px] px-2.5 text-left text-white/80 hover:bg-white/15 hover:text-white ${small?'lg:mx-auto lg:size-11 lg:justify-center lg:px-0':''}`} onClick={()=>setExit(true)} title="Log out">
            <Icon name="logout" size={19}/><span className={small?'lg:sr-only':''}>Log out</span>
          </button>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col lg:h-dvh lg:overflow-hidden">
        <header className="sticky top-0 z-30 flex min-h-[72px] shrink-0 items-center justify-between gap-3 bg-[#F8F9FD]/90 px-4 backdrop-blur-md sm:px-6 dark:bg-[#111221]/90">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button className={`${ghost} lg:hidden`} onClick={()=>setMobile(!mobile)} aria-label="Open navigation" aria-expanded={mobile} aria-controls="workspace-nav"><Icon name="menu"/></button>
            <button className={`${ghost} hidden lg:inline-flex`} onClick={()=>setSmall(!small)} aria-label={small?'Expand sidebar':'Collapse sidebar'} aria-expanded={!small} aria-controls="workspace-nav"><Icon name="panel"/></button>
            <div className="min-w-0">
              <div className="truncate text-[11px] font-semibold text-muted">{employee?'Employee Portal':companyName}</div>
              <div className="truncate text-lg font-extrabold tracking-tight text-navy sm:text-xl">{title}</div>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-2.5">
            <div className="relative hidden sm:block sm:w-[210px] md:w-[240px]">
              <form role="search" onSubmit={e=>{e.preventDefault();if(searchLinks[0])go(searchLinks[0][0]);else if(searchEntries[0])open('view',searchEntries[0].key,searchEntries[0].row);else setPopover('search')}}>
                <Icon name="search" size={16} className="pointer-events-none absolute top-3.5 left-3.5 text-muted"/>
                <input className="h-10 w-full rounded-full border border-[#ECEEF7] bg-white pr-4 pl-9 text-sm text-ink shadow-[0_4px_14px_rgba(87,75,158,0.04)] placeholder:text-muted focus-visible:outline-royal dark:border-line dark:bg-[#1B1D33]" type="search" aria-label="Search workspace" placeholder="Search workspace…" value={q} onFocus={()=>setPopover('search')} onChange={e=>{setQ(e.target.value);setPopover('search')}}/>
              </form>
              {popover==='search'&&search&&<div className={`${card} absolute top-12 right-0 z-40 w-[min(340px,calc(100vw-3rem))] p-2 shadow-xl`}><div className="px-2 pt-1 pb-2 text-xs font-bold text-muted">Search results</div>{searchLinks.map(([key,label])=><button className={`${ghost} w-full justify-start text-left`} onClick={()=>go(key)} key={key}><Icon name={navIcon(key)} size={17}/>{label??modules[key]?.title}</button>)}{searchEntries.map(({key,row})=><button className={`${ghost} w-full justify-start text-left`} onClick={()=>open('view',key,row)} key={row.id}><Icon name={modules[key].icon} size={17}/><span className="min-w-0 truncate">{row.values[key==='people'?1:0]}</span></button>)}{searchEntries.length+searchLinks.length===0&&<p className="px-2 py-3 text-muted">Nothing matches “{q}”.</p>}</div>}
            </div>
            <ThemeSwitch mode={theme} onChange={setTheme}/>
            <button className={`${ghost} relative rounded-full bg-white shadow-[0_4px_14px_rgba(87,75,158,0.05)] dark:bg-[#1B1D33]`} aria-label={unread?`Notifications, ${unread} unread`:'Notifications'} aria-expanded={popover==='bell'} onClick={()=>setPopover(popover==='bell'?null:'bell')}>
              <Icon name="bell" size={18}/>
              {unread>0&&<span className="absolute top-2.5 right-2.5 size-2.5 rounded-full border-2 border-white bg-coral dark:border-[#1B1D33]"/>}
            </button>
            <button className="flex min-h-10 items-center gap-2 rounded-full bg-white p-1 pr-2.5 text-left shadow-[0_4px_14px_rgba(87,75,158,0.05)] hover:bg-[#F3F1FC] transition dark:bg-[#1B1D33] dark:hover:bg-[#262847]" aria-label="User account menu" aria-expanded={popover==='profile'} onClick={()=>setPopover(popover==='profile'?null:'profile')}>
              <Avatar name={displayName} photo={role==="owner"?store.settings[0].logo:myProfile.onboarding?.photo}/>
              <span className="hidden md:block"><strong className="block text-xs leading-tight text-navy">{displayName}</strong><span className="block text-[11px] text-muted">{roleInfo.title}</span></span>
              <Icon name="down" size={14} className="hidden text-muted md:block"/>
            </button>
          </div>
          {popover==='bell'&&<div className={`${card} absolute top-[68px] right-4 z-40 w-[min(370px,calc(100vw-2rem))] p-3.5 shadow-xl`}><div className="flex items-center justify-between gap-2 border-b border-line pb-2"><h2 className="font-bold text-navy">Notifications</h2><button className={`${ghost} text-xs text-royal`} onClick={markAll}>Mark all as read</button></div><div className="max-h-72 divide-y divide-line overflow-auto">{rowsFor('notices').slice(0,6).map(r=><button className="flex min-h-12 w-full items-center gap-2.5 px-2 py-2 text-left hover:bg-[#F3F1FC] rounded-xl" key={r.id} onClick={()=>open('view','notices',r)}><Icon name="bell" size={16} className="text-royal"/><span className="flex-1 text-xs font-medium">{r.values[0]}</span><Badge value={r.values[3]}/></button>)}</div><button className={`${ghost} mt-2 w-full text-xs text-royal`} onClick={()=>go('notices')}>View all notifications <Icon name="arrow" size={15}/></button></div>}
          {popover==='profile'&&<div className={`${card} absolute top-[68px] right-4 z-40 w-[min(280px,calc(100vw-2rem))] p-3 shadow-xl`}><div className="border-b border-line px-2 py-2"><strong className="text-navy">{displayName}</strong><p className="mt-0.5 text-xs text-muted">{companyName}</p></div><button className={`${ghost} mt-1 w-full justify-start text-sm`} onClick={()=>go('profile')}><Icon name="user" size={17}/>{role==="owner"?"Company Profile":"My Profile"}</button><button className={`${ghost} w-full justify-start text-sm`} onClick={()=>{setPopover(null);setExit(true)}}><Icon name="logout" size={17}/>Log out / switch workspace</button></div>}
        </header>
        {popover&&<button className="fixed inset-0 z-20 cursor-default" aria-label="Dismiss menu" tabIndex={-1} onClick={()=>setPopover(null)}/>}
        <main className="min-w-0 flex-1 px-4 pb-6 sm:px-6 lg:overflow-y-auto lg:overscroll-contain">
          {hrClock&&<section className={card+' mb-4 flex flex-wrap items-center justify-between gap-3 p-4'}>
            <div><h2 className="font-bold text-navy">My attendance · {name}</h2>
              <p className="text-sm text-muted">{myPunch?'Check-in '+myPunch.values[2]+' · Check-out '+myPunch.values[3]:'Not checked in today'}</p>
            </div>
            <button className={primary} onClick={clock}><Icon name="clock" size={16}/>{myPunch&&myPunch.values[3]!=='—'?'Checked out · Refresh':myPunch&&myPunch.values[2]!=='—'?'Check out':'Check in'}</button>
          </section>}
          {activeView==='dashboard'?<Dashboard {...{role,name,company:companyName,store:{...store,notices:rowsFor('notices')},own:rowsFor,go,create:(k:string)=>open('create',aliases[k]??k),clock,details:(k:string,r:Entry)=>open('view',k,r),present,unread}}/>:<ModuleScreen key={`${company}-${role}-${activeView}`} id={activeView} title={title} k={aliases[activeView]??activeView} role={role} company={company} all={store} rowsFor={rowsFor} open={open} clock={clock} notify={notify} onAddEmployee={async ({onboardingEntry,documents})=>{await update(s=>{const next=saveOnboarding(s,company,onboardingEntry);return {...next,documents:[...documents,...next.documents]}});if(documents.length)setFiles(prev=>({...prev,...Object.fromEntries(documents.filter(d=>d.resume).map(d=>[d.id,d.resume!]))}));notify('Employee added to directory.')}} onBulkAddEmployees={async entries=>{await update(s=>entries.reduce((acc,entry)=>saveOnboarding(acc,company,entry),s));notify(`${entries.length} employee${entries.length===1?'':'s'} imported.`)}}/>}
        </main>
      </div>
    </div>
    {checkout&&!verifyCheckout&&<Dialog title="Confirm check-out" onClose={()=>setCheckout(null)}>
      <p>You checked in at <strong>{checkout.values[2]}</strong>. Do you want to check out now?</p>
      <div className="mt-5 flex justify-end gap-2">
        <button className={secondary} onClick={()=>setCheckout(null)}>Cancel</button>
        <button className={primary} onClick={()=>{
          if(checkout!==myPunch||checkout.values[1]!==dateAt()){
            setCheckout(null)
            notify('Attendance changed. Check your current status and try again.')
            return
          }
          setVerifyCheckout(true)
        }}>Confirm check-out</button>
      </div>
    </Dialog>}
    {checkout&&verifyCheckout&&(employee||role==='hr')&&<CheckIn mode="checkout" close={()=>{setVerifyCheckout(false);setCheckout(null)}} submit={commitClock}/>}
    {checkIn&&(employee||role==='hr')&&<CheckIn close={()=>setCheckIn(false)} submit={commitClock}/>}
    {profileDialog||(modal?.k==='onboarding'&&!employee?<OnboardingDialog key={modal.mode+'-'+(modal.row?.id??'new')} row={modal.row} mode={modal.mode}
      store={store} company={company} companyName={companyName} close={()=>setModal(null)}
      edit={row=>open('edit','onboarding',row)}
      onDiscard={row=>{
        const original=seed(company).onboarding.find(r=>r.id===row.id)
        update(s=>{
          const onboarding=s.onboarding.filter(r=>r.id!==row.id)
          if(original)onboarding.push(original)
          const candidate=row.onboarding?.candidate
          return candidate?syncCandidate({...s,onboarding},candidate):{...s,onboarding}
        })
        setModal(null)
        notify('Draft discarded.')
      }}
      onSave={async (entry,docs=[])=>{
        await update(s=>{const next=saveOnboarding(s,company,entry);return docs.length?{...next,documents:[...docs,...next.documents]}:next})
        if(docs.length)setFiles(prev=>({...prev,...Object.fromEntries(docs.filter(d=>d.resume).map(d=>[d.id,d.resume!]))}))
        if(entry.values.at(-1)==='Draft'){setModal(null);notify('Onboarding draft saved.')}
        else open('view','onboarding',entry)
      }}/>:modal&&<Workflows completeExit={async (row,docs)=>{
        await update(s=>({...s,exit:s.exit.map(e=>e.id===row.id?row:e),assets:s.assets.map(a=>a.values[2]===row.values[0]?{...a,values:[a.values[0],a.values[1],'Unassigned',a.values[3],dateAt(),a.values[5],'Available']}:a),documents:[...docs,...s.documents.filter(d=>!docs.some(doc=>doc.id===d.id))]}))
        notify('Offboarding completed. Assets unassigned and letters issued.')
      }} key={`${modal.mode}-${modal.k}-${modal.row?.id??''}-${modal.action??''}`} modal={modal} role={role} name={name} all={store} rowsFor={rowsFor} contact={myProfile.onboarding?.email??""} close={()=>setModal(null)} open={open} save={save} change={change} files={files} notify={notify}/>)}
    {exit&&<Dialog title="Log out of ANZEN NID?" onClose={()=>setExit(false)}><p className="leading-6 text-muted">You’ll return to the portal selector. Saved changes remain in the company workspace.</p><div className="mt-5 flex justify-end gap-2"><button className={secondary} onClick={()=>setExit(false)}>Cancel</button><button className={primary} onClick={signOut}>Log out</button></div></Dialog>}
    {toast&&<div role="status" className="fixed right-4 bottom-4 z-50 flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-2xl bg-navy p-2.5 pl-4 text-white shadow-xl"><Icon name="info" size={18} className="text-coral-light"/>{toast}<button aria-label="Dismiss message" onClick={()=>setToast('')} className="grid size-10 shrink-0 place-items-center rounded-xl hover:bg-white/15"><Icon name="x" size={18}/></button></div>}
  </div>
}
