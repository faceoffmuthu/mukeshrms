import {exitSummary} from './service'
import {CheckInEvidence} from './CheckIn'
import Letterhead,{SignedContent,appointmentLines,companyPdf,idCardPdf,offerLines,issueExitLetters,exitTitles,relievingLines,resignationLines} from './Letterhead'
import {ProfileInfo,AppointmentLetter} from './OnboardingDialog'
import {useEffect,useState,type FormEvent} from 'react'
import {dateAt,formatWorkHours,modules,monthName,money,overtimeMinutes,type Entry,type Role,type Store} from './hrms'
import {initialDetails,type OnboardingDetails} from './onboarding'
import {fieldError} from './validation'
import {Avatar,Badge,Dialog,Field,Icon,input,primary,secondary} from './ui'
import {pdf,saveFile,type OpenModal} from './ModuleScreen'
import {Progress} from './Dashboard'

export type Modal={mode:'view'|'edit'|'create'|'confirm';k:string;row?:Entry;action?:string}
const statuses:Record<string,string[]>={people:['Active','On leave','Inactive'],attendance:['Present','Late','Absent','Half day','On leave','Not checked in'],leave:['Pending','Approved','Rejected'],payroll:['Pending','Approved','Rejected'],projects:['In progress','Review','Completed','On hold'],allocation:['Active','Inactive'],timesheets:['Draft','Submitted','Approved','Rejected'],recruitment:['Applied','Screening','Interview','Offer','Selected','Hired'],jobs:['Open','Closed','On hold'],onboarding:['Pending','In progress','Completed'],performance:['In progress','Completed'],training:['In progress','Completed'],assets:['Available','Assigned','Return requested','Submitted','Returned','Repair'],documents:['Pending','Verified','Rejected'],exit:['Pending','In progress','Approved','Completed','Rejected'],accounts:['Active','Inactive'],corrections:['Pending','Approved','Rejected'],remote:['Pending','Approved','Rejected'],support:['Open','In progress','Resolved']}
const amount=(s:string)=>Number(s.replace(/[^\d.]/g,''))||0
type Attach=Record<string,File>
type Props={completeExit:(row:Entry,docs:Entry[])=>Promise<void>;modal:Modal;role:Role;name:string;all:Store;rowsFor:(key:string)=>Entry[];contact:string;close:()=>void;open:OpenModal;save:(k:string,values:string[],row?:Entry,file?:File)=>string|undefined;change:(k:string,row:Entry,action:string)=>void;files:Attach;notify:(s:string)=>void}
function LetterPreview({file,title}:{file:File;title:string}){
  const [url,setUrl]=useState('')
  useEffect(()=>{
    const src=URL.createObjectURL(file)
    setUrl(src)
    return ()=>URL.revokeObjectURL(src)
  },[file])
  return <details className="w-full rounded-xl border border-line p-3">
    <summary className="cursor-pointer font-semibold text-royal">{title} preview</summary>
    {url&&<iframe title={title} src={url} loading="lazy" className="mt-3 h-[60vh] w-full"/>}
  </details>
}

export default function Workflows({completeExit,modal,role,name,all,rowsFor,contact,close,open,save,change,files,notify}:Props){
  const {k,row,mode,action}=modal,m=modules[k],employee=role==='employee',fields=k==='profile'?['Email']:k==='people'?[...m.fields,'Email']:m.fields
  const [detailTab,setDetailTab]=useState('Personal'),[f,setF]=useState<File>(),[error,setError]=useState('')
  const [employeeTab,setEmployeeTab]=useState('Personal')
  const [employeeDetails,setEmployeeDetails]=useState<OnboardingDetails>(()=>{const info=row?.onboarding??all.onboarding.find(e=>e.id===row?.onboardingId)?.onboarding??all.profiles.find(e=>e.onboarding?.employeeNumber===row?.values[0])?.onboarding;return {...initialDetails(),...info,email:row?.email??info?.email??'',designation:row?.values[3]??info?.designation??''}})
  const [employeeValues,setEmployeeValues]=useState<string[]>(()=>row?.values?[...row.values.slice(0,5),row.email??row.onboarding?.email??all.onboarding.find(e=>e.id===row.onboardingId)?.onboarding?.email??'']:[])
  const [assetChoices,setAssetChoices]=useState<Record<string,string>>({})
  const randomAssetId=()=>{
    let code=''
    do{code='AST-'+Math.floor(1000+Math.random()*9000)}while(all.assets.some(a=>a.values[0]===code))
    return code
  }
  const [values,setValues]=useState(()=>k==='profile'?[contact]:fields.map((label,i)=>k==='people'&&label==='Email'?(row?.email||row?.onboarding?.email||''):row?.values[i]??(
    k==='assets'&&label==='Asset ID'?randomAssetId():label==='Employee'&&employee?name:label==='Status'?statuses[k]?.[0]??'Active':label==='Period'?monthName:/^(From|To|Date|Work date|Start date|Issue date)$/.test(label)?dateAt():label==='End date'?dateAt(30):label==='Check-out'||label==='Hours'?'—':label==='Progress'?'0':label==='Access'?'Restricted':k==='exit'&&label==='Notice period'?dateAt(30):k==='exit'&&label==='Asset return'?'Assigned':k==='exit'&&label==='Settlement'?dateAt():k==='exit'&&label==='Knowledge transfer'?'Pending':'')))
  const [issuing,setIssuing]=useState(false)
  async function finish(v:string[]){
    if(!row||employee||issuing)return
    setIssuing(true)
    setError('')
    try{
      const completed={...row,values:[...v.slice(0,6),'Completed']}
      const docs=await issueExitLetters(all,completed)
      const sameExit=row.values[6]==='Completed'&&row.values[0]===v[0]&&row.values[2]===v[2]
      await completeExit(completed,sameExit?docs.filter(doc=>!all.documents.some(d=>d.id===doc.id&&d.resume)):docs)
      close()
    }catch(e){setError(e instanceof Error?e.message:'Could not issue letters. Please retry.')}
    finally{setIssuing(false)}
  }
  const service=k==='exit'&&!employee&&values[0]?<p className="rounded-xl bg-canvas p-3 font-medium text-navy">{exitSummary(all,values)}</p>:null
  const selfEdit=employee&&k==='profile'
  const resume=row?.resume
  const profileDetail=(k==='people'||k==='profile')&&row
  const tabs=['Personal','Employment','Bank','Salary','Skills','Documents']
  const profileEmployee=profileDetail?row.values[1]:''
  const sourcePay=rowsFor('payroll').find(r=>r.values[0]===profileEmployee)
  const linked=profileDetail?(all.onboarding.find(e=>e.id===row.onboardingId)??all.profiles.find(e=>e.onboarding?.employeeNumber===row.values[0])):undefined
  const profileEntry=linked??(row?.onboarding?{...row,values:[row.values[1],row.values[2]??'','','','','','Completed']}:undefined)
  const profileData=profileEntry?.onboarding??row?.onboarding
  const details:Record<string,[string,string][]>={Personal:[['Full name',profileEmployee],['Employee ID',row?.values[0]??''],['Email',row?.email||profileData?.email||''],['Phone number',profileData?.phone??''],['WhatsApp number',profileData?.whatsapp??''],['Date of birth',profileData?.dob??''],['Blood group',profileData?.blood??''],['Address',profileData?.address??''],['City',profileData?.city??''],['District',profileData?.district??''],['State',profileData?.state??''],['Pincode',profileData?.pincode??'']],Employment:[['Employee ID',row?.values[0]??''],['Department',row?.values[2]??''],['Designation',row?.values[3]??''],['Status',row?.values[4]??''],['Joining date',profileData?.joiningDate??row?.date??''],['Experience (years)',profileData?.experience??''],['Education',profileData?.education??''],['Manager',all.people[1]?.values[1]??'Not assigned']],Bank:[['Account holder',profileData?.holder??''],['Bank',profileData?.bank??''],['Account number',profileData?.account?`•••• ${profileData.account.slice(-4)}`:''],['IFSC',profileData?.ifsc??''],['PAN',profileData?.pan?`••••••${profileData.pan.slice(-4)}`:''],['Aadhaar',profileData?.aadhaar?`••••••••${profileData.aadhaar.slice(-4)}`:'']],Salary:sourcePay?[['Period',sourcePay.values[1]],['Monthly gross',sourcePay.values[8]],['Monthly net',sourcePay.values[9]],['Status',sourcePay.values.at(-1)??'']]:[['Salary information','No payroll record available']],Skills:rowsFor('training').filter(r=>r.values[0]===profileEmployee).map(r=>[r.values[1],r.values[2]]),Documents:rowsFor('documents').filter(r=>r.values[2]===profileEmployee).map(r=>[r.values[0],r.values.at(-1)??''])}
  if(profileEntry?.onboarding?.issued){
    const info=profileEntry.onboarding
    details.Bank=[['Account holder',info.holder],['Bank name',info.bank],['Account number','•••• '+info.account.slice(-4)],['IFSC',info.ifsc]]
    details.Employment.push(['Joining date',info.joiningDate],['Compensation',info.compensation||'—'])
    if(info.issued)details.Documents.unshift(['Appointment letter',info.issued])
    if(info.candidate?.resume)details.Documents.unshift(['Resume',info.candidate.resume.name])
  }
  const options=(label:string) => {
    if(label==='Status')return statuses[k]
    if(['Employee','Department head','Project manager','Assigned employee','Recruiter','Hiring lead'].includes(label))return [...all.people.filter(r=>r.values.at(-1)!=='Inactive').map(r=>r.values[1]),...(label==='Assigned employee'?['Unassigned']:[])]
    if(label==='Project')return rowsFor('projects').map(r=>r.values[0])
    if(label==='Department'&&k!=='departments')return [...new Set([...all.departments.map(r=>r.values[0]),...all.people.map(r=>r.values[2])])]
    if(label==='Leave type'&&k==='leave')return all.policies.map(r=>r.values[0])
    if(label==='Job opening')return all.jobs.filter(r=>r.values.at(-1)==='Open').map(r=>r.values[0])
    if(label==='Access')return ['Restricted','Company-wide']
    if(label==='Condition')return ['New','Excellent','Good','Fair','Damaged']
    if(label==='Category'&&k==='documents')return ['Employment','Identity','Policy','Certification','Other']
    if(k==='exit'&&label==='Asset return')return ['Assigned','Submitted','Returned']
    if(label==='Notification preference')return ['In-app notifications','Critical notifications only','Muted']
    if(label==='Date format')return ['DD/MM/YYYY','YYYY-MM-DD','MM/DD/YYYY']
    return undefined
  }
  const pfEsiExempt=all.people.length<20
  const otMinutes=k==='payroll'&&values[0]?all.attendance.filter(r=>r.values[0]===values[0]).reduce((sum,r)=>sum+overtimeMinutes(r.values[2],r.values[3]),0):0
  const otPayFor=(basic:number,allowances:number)=>otMinutes>0?Math.round((otMinutes/60)*((basic+allowances)/(26*8.5))):0
  const hidden=(label:string)=>selfEdit?false:(employee&&['Employee','Status'].includes(label))||
    (mode==='create'&&['people','payroll','leave','exit','timesheets','corrections','remote','support','documents','accounts'].includes(k)&&label==='Status')||
    (k==='exit'&&['Knowledge transfer','Asset return','Settlement'].includes(label))||
    (k==='payroll'&&(['Gross','Net pay'].includes(label)||(pfEsiExempt&&['PF','ESI'].includes(label))))||(k==='settings'&&['Company code','Employees','HR administrators','Subscription','Status'].includes(label))||
    (k==='preferences'&&label==='Status')||(k==='people'&&mode==='create'&&label==='Employee ID')
  const isDate=(label:string)=>/^(From|To|Date|Work date|Start date|End date|Issue date|Return date|Interview date)$/.test(label)
  const numeric=['Basic','Allowances','PF','ESI','Professional tax','Income tax','Billable hours','Non-billable hours','Employees','Progress','Allocation']
  const toNum=(v:string)=>v.replace(/[₹,%]/g,'')
  const newValue=(i:number,v:string)=>setValues(a=>a.map((x,j)=>i===j?v:x))
  const computed=()=>{const v=values.map(x=>x.trim());if(k==='payroll'){const a=v.slice(2,8).map(amount);if(pfEsiExempt){a[2]=0;a[3]=0}const otPay=otPayFor(a[0],a[1]);const gross=a[0]+a[1]+otPay;v[8]=money(gross);v[9]=money(Math.max(0,gross-a.slice(2).reduce((x,y)=>x+y,0)));for(let i=2;i<=7;i++)v[i]=money(a[i-2])}
  if(k==='projects'||k==='training'||k==='allocation'){const i=fields.indexOf(k==='allocation'?'Allocation':'Progress');if(i!==-1)v[i]=`${Math.min(100,Math.max(0,parseFloat(v[i])||0))}%`}
  if(k==='documents'&&f&&!v[0])v[0]=f.name
  if(k==='attendance'&&v[2]&&v[3]&&v[2]!=='—'&&v[3]!=='—'){const mins=(s:string)=>{const [h,m]=s.split(':').map(Number);return h*60+m};const elapsed=Math.max(0,mins(v[3])-mins(v[2]));v[4]=formatWorkHours(elapsed)}
  return v}
  function submit(e:FormEvent){e.preventDefault();const v=computed();const optionalFields=['Return date','Interview date','Check-out','Hours','Professional tax','Income tax','ESI','PF','Non-billable hours','Allowances'];for(let i=0;i<fields.length;i++){if(hidden(fields[i]))continue;const issue=fieldError(fields[i],v[i]??'',optionalFields.includes(fields[i]));if(issue){setError(issue);return}}if((k==='leave'&&v[2]>v[3])||(k==='projects'&&v[3]>v[4])){setError('End date must be on or after the start date.');return}
    if(k==='timesheets'&&(Number(v[4])+Number(v[5])<=0||Number(v[4])+Number(v[5])>24)){setError('Enter more than 0 and no more than 24 hours for a work date.');return}
    if(k==='documents'&&mode==='create'&&!f){setError('Select a file to upload.');return}
    if(k==='recruitment'){
      const phone=v[fields.indexOf('Phone number')]
      if(phone&&!/^\d{10}$/.test(phone)){setError('Enter a valid 10-digit phone number.');return}
      if(f&&!/\.(pdf|docx?)$/i.test(f.name)){setError('Choose a PDF, DOC or DOCX resume.');return}
    }
    if(k==='payroll'&&amount(v[6])+amount(v[7])+amount(v[4])+amount(v[5])>amount(v[8])){setError('Deductions cannot exceed gross salary.');return}
    if(k==="exit"&&v[6]==="Completed"){void finish(v);return}
    const issue=save(k,v,row,f);if(issue)setError(issue);else close()
  }
  if(mode==='confirm'&&row&&action&&k==='attendance'&&!employee&&action.startsWith('Revoke '))return <Dialog title={action+'?'} onClose={close}>
    <p className="font-bold">{row.values[0]} · {row.values[1]}</p>
    <p className="my-4">{action==='Revoke check-in'
      ? 'This clears the check-in, its verification, any check-out and worked hours. A new check-in will require verification.'
      : 'Remove the check-out at '+row.values[3]+' and clear worked hours? The check-in will remain.'+(row.values[1]===dateAt()?' The employee can check out again today.':'')}</p>
    <div className="flex justify-end gap-2"><button className={secondary} onClick={close}>Cancel</button>
      <button className={primary} onClick={()=>{change(k,row,action);close()}}>{action}</button></div>
  </Dialog>
  if(mode==='confirm'&&row&&action)return <Dialog title={`${action}?`} onClose={close}><p className="leading-6 text-muted">You’re about to {action.toLowerCase()} <strong className="text-ink">{row.values[k==='people'?1:0]}</strong>. This updates the current company demo workspace.</p><div className="mt-5 flex flex-wrap justify-end gap-2"><button className={secondary} onClick={close}>Cancel</button><button className={primary} onClick={()=>{change(k,row,action);close()}}>Confirm</button></div></Dialog>
  if(mode==='view'&&row){
    const status=row.values[m.fields.indexOf('Status')],acts:string[]=[]
    if(!employee&&['leave','payroll','corrections','remote'].includes(k)&&status==='Pending')acts.push('Approve','Reject')
    if(!employee&&k==='exit'&&['Pending','In progress'].includes(status))acts.push('Accept the Resignation','Reject')
    if(k==='timesheets'&&(status==='Draft'||status==='Rejected'))acts.push('Submit timesheet')
    if(!employee&&k==='timesheets'&&status==='Submitted')acts.push('Approve','Reject')
    if(!employee&&k==='people'&&status!=='Inactive')acts.push('Deactivate')
    if(k==='notices'&&status==='Unread')acts.push('Mark as read')
    if(!employee&&k==='documents'&&status==='Pending')acts.push('Verify')
    if(!employee&&k==='recruitment'){
      if(status==='Applied')acts.push('Move to screening')
      if(status==='Screening')acts.push('Schedule interview')
      if(status==='Interview')acts.push('Move to offer')
      if(['Applied','Screening','Interview','Offer'].includes(status))acts.push('Select candidate')
      if(['Offer','Selected'].includes(status))acts.push('Convert to employee')
    }
    if(employee&&k==='assets'&&status==='Assigned')acts.push('Request return','Report repair')
    if(!employee&&k==='assets'&&status==='Assigned')acts.push('Mark submitted','Return asset')
    if(!employee&&k==='assets'&&['Return requested','Submitted'].includes(status))acts.push('Accept','Decline')
    const punches=!employee&&(k==='attendance'||(k==='corrections'&&status==='Approved'))
      ? all.attendance.filter(a=>a.values[0]===row.values[0]&&a.values[1]===row.values[1]&&(k!=='attendance'||a.id===row.id))
      : []
    const punch=punches.length===1?punches[0]:undefined
    const settings=all.settings[0]
    const offer=k==='recruitment'&&['Offer','Selected','Hired'].includes(status)
    const assignedAssets=k==='exit'?all.assets.filter(a=>a.values[2]===row.values[0]&&a.values[6]!=='Returned'):[]
    const assetsReturned=k==='exit'&&row.values[4]==='Returned'&&assignedAssets.length===0
    const assetsSubmitted=k==='exit'&&['Submitted','Returned'].includes(row.values[4])&&assignedAssets.length===0
    const letters=k==='exit'&&status==='Completed'?exitTitles.map((title,i)=>({title,file:all.documents.find(d=>d.id==='exit-'+i+'-'+row.id&&d.values[2]===row.values[0])?.resume})):[]

    const resignLines=k==='exit'?resignationLines(row,settings.values[0]):[]
    const lines=offer?offerLines(row,settings.values[0]):[]
    const download=async()=>{
      try{
        if(k==='payroll'||offer)await companyPdf(settings,offer?'Offer letter':'Payslip',row,lines)
        else if(k==="documents"&&row.resume)saveFile(row.resume.name,row.resume)
        else if(files[row.id])saveFile(files[row.id].name,files[row.id])
        else pdf(row.values[0],'Document · '+row.values[0],m.fields.map((label,i)=>label+': '+row.values[i]))
        notify('Downloaded.')
      }catch{notify('Unable to generate document. Check the company logo.')}
    }
    const downloadResignation=()=>companyPdf(settings,'Resignation letter',row,resignLines).then(()=>notify('Resignation letter downloaded.')).catch(()=>notify('Unable to generate resignation letter.'))
    const canEdit=employee?(['profile','timesheets','exit'].includes(k)&&(k!=='timesheets'||['Draft','Rejected'].includes(status))&&(k!=='exit'||!['Approved','Completed'].includes(status))):!['notices','reports'].includes(k)
    const canDown=k==='documents'||(k==='payroll'&&(!employee||status==='Approved'))||(k==='recruitment'&&['Offer','Selected','Hired'].includes(status))
    return <Dialog title={profileDetail?'Employee profile':k==='payroll'?'Payslip preview':k==='documents'?'Document preview':`${m.title} details`} onClose={close}>
      {k==='payroll'&&<Letterhead settings={settings}/>}
      <div className="flex items-center gap-3"><Avatar photo={profileData?.photo} name={profileEmployee||row.values[0]}/><div className="min-w-0 flex-1"><h3 className="text-lg font-bold break-words">{profileEmployee||row.values[0]}</h3><p className="mt-1 text-muted">{profileDetail?row.values[3]:m.title}</p></div>{status&&<Badge value={status}/>}</div>
      {service}
      {profileDetail&&<div className="mt-4 flex flex-wrap gap-1 border-b border-line">{tabs.map(t=><button aria-pressed={detailTab===t} className={`min-h-11 rounded-t-lg px-3 font-semibold ${detailTab===t?'bg-blue-50 text-royal':'text-muted hover:bg-blue-50'}`} onClick={()=>setDetailTab(t)} key={t}>{t}</button>)}</div>}
      {profileEntry&&detailTab==='Personal'?<div className="mt-4"><ProfileInfo entry={profileEntry} companyName={all.settings[0].values[0]} settings={all.settings[0]}/></div>:<dl className="mt-4 grid gap-2 sm:grid-cols-2">{(profileDetail?details[detailTab]:m.fields.map((label,i)=>[k==='exit'?(label==='Employee'?'Name':label==='Notice period'?'Last working date':label==='Reason'?'Relieving reason':label==='Asset return'?'Asset submission':label==='Settlement'?'Asset submission date':label==='Status'?'Asset status':label):label,k==='exit'&&label==='Status'?(assetsSubmitted?'Completed':row.values[i]):row.values[i]] as [string,string]).filter(([label])=>k!=='exit'||label!=='Knowledge transfer')).map(([label,v])=><div key={label} className="min-w-0 rounded-lg bg-canvas p-3"><dt className="mb-1 text-muted">{label}</dt><dd className="font-semibold break-words">{label==='Progress'?<Progress value={v}/>:v||'—'}</dd></div>)}</dl>}
      {(profileEntry?.onboarding||profileDetail)&&detailTab==='Documents'&&<div className="mt-4 grid gap-2">
        <div className="flex flex-wrap gap-2">
          <button type="button" className={secondary} onClick={()=>companyPdf(settings,'Appointment letter',row,appointmentLines(row,settings.values[0],profileEntry)).then(()=>notify('Appointment letter downloaded.')).catch(()=>notify('Unable to generate appointment letter.'))}><Icon name="download" size={16}/>Appointment letter</button>
          <button type="button" className={secondary} onClick={()=>{const exitEntry=all.exit.find(e=>e.values[0]===profileEmployee)??{id:row.id,values:[profileEmployee,'',row.date??dateAt()]};companyPdf(settings,'Relieving letter',exitEntry,relievingLines(exitEntry,settings.values[0])).then(()=>notify('Relieving letter downloaded.')).catch(()=>notify('Unable to generate relieving letter.'))}}><Icon name="download" size={16}/>Relieving letter</button>
          <button type="button" className={primary} onClick={()=>idCardPdf(settings,row,profileEntry).then(()=>notify('ID card downloaded.')).catch(()=>notify('Unable to generate ID card.'))}><Icon name="download" size={16}/>Generate ID card</button>
        </div>
        {profileEntry?.onboarding?.candidate?.resume&&<button className={secondary} onClick={()=>{const file=profileEntry.onboarding?.candidate?.resume;if(file)saveFile(file.name,file)}}>Download resume</button>}
        {profileEntry?.onboarding?.issued&&<AppointmentLetter entry={profileEntry} companyName={all.settings[0].values[0]} settings={all.settings[0]}/>}
      </div>}
      {k==='payroll'&&<SignedContent settings={settings}/>}
      {offer&&<details className="mt-4 rounded-xl border border-line p-4"><summary className="mb-3 cursor-pointer font-semibold text-royal">Offer letter preview</summary><Letterhead settings={settings}/><SignedContent settings={settings} lines={lines}/></details>}
      {k==='exit'&&<section className="mt-4 space-y-2.5 rounded-xl border border-line bg-canvas p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-bold text-navy">Asset management · Status (read-only)</h4>
          <Badge value={assetsReturned?'Returned':row.values[4]||'Assigned'}/>
        </div>
        {assignedAssets.length>0?<div className="space-y-2">
          <p className="text-xs text-muted">Asset statuses are managed in Asset Management (cannot be edited here):</p>
          <div className="space-y-1.5">
            {assignedAssets.map(a=><div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-white px-3 py-2 text-xs dark:bg-[#1B1D33]">
              <span><strong>{a.values[0]}</strong> · {a.values[1]} ({a.values[5]})</span>
              <Badge value={a.values[6]}/>
            </div>)}
          </div>
        </div>:<p className="text-xs text-muted">{assetsReturned?'All assets have been returned in Asset Management.':'No pending assets assigned to this employee.'}</p>}
      </section>}
      {k==='exit'&&<details className="mt-4 rounded-xl border border-line p-4"><summary className="mb-3 cursor-pointer font-semibold text-royal">Resignation letter preview</summary><Letterhead settings={settings}/><SignedContent settings={settings} lines={resignLines}/></details>}
      {k==='exit'&&<section className="mt-4 space-y-3">
        {!employee&&status==='Approved'&&<button disabled={issuing} className={primary} onClick={()=>finish(row.values)}>{issuing?'Generating letters…':'Complete offboarding and issue letters'}</button>}
        {letters.length>0&&<div className="flex flex-wrap gap-2">
          {letters.map(({title,file})=>file&&<button key={title} className={secondary} onClick={()=>saveFile(file.name,file)}><Icon name="download" size={17}/>{title}</button>)}
          {letters.map(({title,file})=>file&&<LetterPreview key={title+"-preview"} file={file} title={title}/>)}
          {!employee&&letters.some(l=>!l.file)&&<button disabled={issuing} className={primary} onClick={()=>finish(row.values)}>Issue missing letters</button>}
        </div>}
        {error&&<p role="alert" className="text-rose-600">{error}</p>}
      </section>}
      {resume&&<div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-canvas p-3">
        <span className="min-w-0 break-all">{resume.name}</span>
        <button className={secondary} onClick={()=>saveFile(resume.name,resume)}><Icon name="download" size={17}/>Download resume</button>
      </div>}
      {punch&&<section className="mt-4 rounded-xl border border-line p-4">
        <h4 className="font-bold text-navy">Attendance · {punch.values[1]}</h4>
        <p className="my-2 text-muted">Check-in {punch.values[2]} · Check-out {punch.values[3]}</p>
        <div className="flex flex-wrap gap-2">
          {['Revoke check-in','Revoke check-out'].map((action,i)=>punch.values[2+i]&&punch.values[2+i]!=='—'&&<button key={action} className={secondary} onClick={()=>open('confirm','attendance',punch,action)}>{action}</button>)}
        </div>
      </section>}
      {!employee&&k==='corrections'&&status==='Approved'&&!punch&&<p className="mt-3 text-muted">{punches.length?'Multiple attendance records found. Open Daily records to select one.':'No attendance record for this date.'}</p>}
      {k==='attendance'&&<CheckInEvidence row={row}/>}
      {profileDetail&&details[detailTab].length===0&&<p className="mt-3 text-muted">No records in this section.</p>}
      {k==='projects'&&<div className="mt-4"><h4 className="font-bold">Assigned team</h4><ul className="mt-2 space-y-1">{rowsFor('allocation').filter(r=>r.values[0]===row.values[0]).map(r=><li key={r.id} className="text-muted">{r.values[1]} · {r.values[2]} · {r.values[3]}</li>)}</ul></div>}
      {k==='documents'&&<p className="mt-4 text-muted">{files[row.id]?`${files[row.id].name} · ${Math.ceil(files[row.id].size/1024)} KB. Download the original file to open it.`:'This is a fictional document. Download its demo summary as a PDF.'}</p>}
      <div className="mt-5 flex flex-wrap justify-end gap-2">{profileDetail&&<><button type="button" className={secondary} onClick={()=>companyPdf(settings,'Appointment letter',row,appointmentLines(row,settings.values[0],linked)).then(()=>notify('Appointment letter downloaded.')).catch(()=>notify('Unable to generate appointment letter.'))}><Icon name="download" size={16}/>Appointment letter</button><button type="button" className={secondary} onClick={()=>{const exitEntry=all.exit.find(e=>e.values[0]===profileEmployee)??{id:row.id,values:[profileEmployee,'',row.date??dateAt()]};companyPdf(settings,'Relieving letter',exitEntry,relievingLines(exitEntry,settings.values[0])).then(()=>notify('Relieving letter downloaded.')).catch(()=>notify('Unable to generate relieving letter.'))}}><Icon name="download" size={16}/>Relieving letter</button><button type="button" className={secondary} onClick={()=>idCardPdf(settings,row,linked).then(()=>notify('ID card downloaded.')).catch(()=>notify('Unable to generate ID card.'))}><Icon name="download" size={16}/>ID card</button></>}{k==='exit'&&<button className={secondary} onClick={downloadResignation}><Icon name="download" size={17}/>Resignation letter</button>}{canDown&&<button className={secondary} onClick={download}><Icon name="download" size={17}/>{k==='recruitment'?'Generate offer letter':'Download'}</button>}{canEdit&&<button className={secondary} onClick={()=>open('edit',k,row)}><Icon name="edit" size={17}/>Edit</button>}{acts.map(a=><button key={a} disabled={k==='exit'&&a==='Accept the Resignation'&&!assetsReturned} className={a==='Reject'||a==='Deactivate'||a==='Decline'?secondary:primary} onClick={()=>open('confirm',k,row,a)}>{a}</button>)}</div>
    </Dialog>
  }
  if(mode==='edit'&&k==='people'&&row){
    const detailField=(label:string,key:keyof OnboardingDetails,type='text')=>{
      const value=employeeDetails[key]
      if(typeof value!=='string')return null
      return <Field key={key} label={label}><input className={input} type={type} value={value} onChange={e=>setEmployeeDetails(old=>({...old,[key]:e.target.value}))}/></Field>
    }
    const setEmployeeValue=(index:number,value:string)=>setEmployeeValues(old=>old.map((current,i)=>i===index?value:current))
    const submitEmployee=(e:FormEvent)=>{
      e.preventDefault()
      const email=employeeDetails.email.trim().toLowerCase()
      const validation=[['Employee ID',employeeValues[0]??'',false],['Full name',employeeValues[1]??'',false],['Department',employeeValues[2]??'',true],['Designation',employeeValues[3]??'',false],['Status',employeeValues[4]??'',false],['Email',email,true],['Phone number',employeeDetails.phone,true],['WhatsApp number',employeeDetails.whatsapp,true],['Pincode',employeeDetails.pincode,true],['Date of birth',employeeDetails.dob,true],['Joining date',employeeDetails.joiningDate,true],['Experience',employeeDetails.experience,true],['PAN',employeeDetails.pan,true],['Aadhaar',employeeDetails.aadhaar,true],['Account holder name',employeeDetails.holder,true],['Bank account number',employeeDetails.account,true],['IFSC code',employeeDetails.ifsc,true]] as const
      for(const [label,value,optional] of validation){const issue=fieldError(label,value,optional);if(issue){setError(issue);return}}
      if(employeeDetails.photo&&(!employeeDetails.photo.type.startsWith('image/')||employeeDetails.photo.size>10*1024*1024)){setError('Choose a profile image up to 10 MB.');return}
      const updatedDetails={...employeeDetails,email,employeeNumber:employeeValues[0],designation:employeeValues[3]}
      const updatedRow={...row,email,onboarding:updatedDetails}
      const issue=save('people',[...employeeValues.slice(0,5),email],updatedRow)
      if(issue)setError(issue);else close()
    }
    return <Dialog title="Edit employee profile" onClose={close}>
      <form className="grid gap-4" onSubmit={submitEmployee}>
        <div className="flex flex-wrap gap-1 border-b border-line">
          {['Personal','Employment','Bank & identity'].map(tab=><button type="button" key={tab} aria-pressed={employeeTab===tab} className={`min-h-11 rounded-t-lg px-3 font-semibold ${employeeTab===tab?'bg-blue-50 text-royal':'text-muted hover:bg-blue-50'}`} onClick={()=>setEmployeeTab(tab)}>{tab}</button>)}
        </div>
        {employeeTab==='Personal'&&<div className="grid gap-3 sm:grid-cols-2">
          <Field label="Full name"><input required className={input} value={employeeValues[1]??''} onChange={e=>setEmployeeValue(1,e.target.value)}/></Field>
          <Field label="Email"><input type="email" className={input} value={employeeDetails.email} onChange={e=>setEmployeeDetails(old=>({...old,email:e.target.value}))}/></Field>
          {detailField('Phone number','phone','tel')}{detailField('WhatsApp number','whatsapp','tel')}{detailField('Date of birth','dob','date')}
          <Field label="Blood group"><select className={input} value={employeeDetails.blood} onChange={e=>setEmployeeDetails(old=>({...old,blood:e.target.value}))}><option value="">Select blood group</option>{['A+','A-','B+','B-','AB+','AB-','O+','O-','Unknown'].map(v=><option key={v}>{v}</option>)}</select></Field>
          {detailField('Address line 1','address')}{detailField('Address line 2','address2')}{detailField('City','city')}{detailField('District','district')}{detailField('State','state')}{detailField('Pincode','pincode')}
          <Field label="Profile photo"><input type="file" accept="image/*" className={`${input} h-auto py-2`} onChange={e=>{const photo=e.target.files?.[0];if(photo)setEmployeeDetails(old=>({...old,photo}))}}/></Field>
        </div>}
        {employeeTab==='Employment'&&<div className="grid gap-3 sm:grid-cols-2">
          <Field label="Employee ID"><input required className={input} value={employeeValues[0]??''} onChange={e=>setEmployeeValue(0,e.target.value)}/></Field>
          <Field label="Department"><input className={input} value={employeeValues[2]??''} onChange={e=>setEmployeeValue(2,e.target.value)}/></Field>
          <Field label="Designation"><input required className={input} value={employeeValues[3]??''} onChange={e=>{setEmployeeValue(3,e.target.value);setEmployeeDetails(old=>({...old,designation:e.target.value}))}}/></Field>
          <Field label="Status"><select className={input} value={employeeValues[4]??'Active'} onChange={e=>setEmployeeValue(4,e.target.value)}>{statuses.people.map(s=><option key={s}>{s}</option>)}</select></Field>
          {detailField('Joining date','joiningDate','date')}{detailField('Experience (years)','experience','number')}{detailField('Education','education')}{detailField('Compensation','compensation')}
        </div>}
        {employeeTab==='Bank & identity'&&<div className="grid gap-3 sm:grid-cols-2">
          {detailField('PAN','pan')}{detailField('Aadhaar number','aadhaar')}{detailField('Bank name','bank')}{detailField('Account holder','holder')}{detailField('Account number','account')}{detailField('IFSC code','ifsc')}
        </div>}
        {error&&<p role="alert" className="rounded-lg bg-rose-50 p-3 text-rose-900">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-line pt-3"><button type="button" className={secondary} onClick={close}>Cancel</button><button className={primary}>Save changes</button></div>
      </form>
    </Dialog>
  }
  const computedValues=computed()
  return <Dialog title={mode==='create'?(m.action??`Add ${m.title}`):selfEdit?'Edit profile':`Edit ${k==='people'?'employee':m.title.toLowerCase()}`} onClose={close}>
    <form className="grid gap-4" onSubmit={submit}>{service}<div className="grid gap-3 sm:grid-cols-2">{fields.map((label,i)=>{
      if(hidden(label)||(k==='people'&&label==='Department'))return null
      if(k==='recruitment'&&['Email','Phone number','Years of experience'].includes(label)){
        const experience=label==='Years of experience'
        return <Field key={label} label={label}>
          <input className={input} required={mode==='create'||!!row?.values[i]}
            type={experience?'number':label==='Email'?'email':'tel'} min={experience?0:undefined} step={experience?'any':undefined}
            inputMode={label==='Phone number'?'numeric':undefined} maxLength={label==='Phone number'?10:undefined}
            placeholder={experience?'0':label==='Email'?'candidate@example.com':'9876543210'}
            value={values[i]} onChange={e=>newValue(i,label==='Phone number'?e.target.value.replace(/\D/g,'').slice(0,10):e.target.value)}/>
        </Field>
      }
      const displayLabel=k==='exit'?(label==='Employee'?'Name':label==='Notice period'?'Last working date':label==='Reason'?'Relieving reason':label==='Asset return'?'Asset submission':label==='Settlement'?'Asset submission date':label):label
      const exitDate=k==='exit'&&(label==='Notice period'||label==='Settlement')
      const opts=options(label),v=values[i]??'', long=['Reason','Details','Task','Manager feedback','Self-assessment','Permissions','Address','Designation hierarchy'].includes(label),optional=['Return date','Interview date','Check-out','Hours','Professional tax','Income tax','ESI','PF','Non-billable hours','Allowances'].includes(label)
      return <div key={label} className={long?'sm:col-span-2':''}><Field label={displayLabel}>
        {opts?<select required={!optional} className={input} value={v} onChange={e=>newValue(i,e.target.value)}><option value="">Select {displayLabel.toLowerCase()}</option>{v&&!opts.includes(v)&&<option>{v}</option>}{opts.map(o=><option key={o}>{o}</option>)}</select>:
        long?<textarea required className={`${input} min-h-20 py-2`} value={v} onChange={e=>newValue(i,e.target.value)} placeholder={`Enter ${displayLabel.toLowerCase()}`}/>:
        <input required={!optional&&!(k==='documents'&&label==='Document'&&!!f)} className={input} type={exitDate||isDate(label)?'date':label.toLowerCase().includes('email')?'email':numeric.includes(label)?'number':label==='Check-in'||label==='Check-out'?'time':'text'} min={numeric.includes(label)?0:undefined} max={['Progress','Allocation'].includes(label)?100:label.includes('hours')?24:undefined} step={label.includes('hours')?.25:undefined} value={numeric.includes(label)?toNum(v):v==='—'&&(optional||isDate(label))?'':(exitDate||isDate(label))&&!v.match(/^\d{4}-\d{2}-\d{2}$/)?'':v} onChange={e=>newValue(i,e.target.value)} placeholder={k==='documents'&&f&&label==='Document'?f.name:`Enter ${displayLabel.toLowerCase()}`}/>}
      </Field></div>})}</div>
      {k==='recruitment'&&<div className="min-w-0">
        <Field label={resume?'Replace resume':'Resume'}>
          <input className={`${input} min-w-0 h-auto cursor-pointer py-2 file:mr-3 file:font-semibold file:text-royal`} type="file"
            required={mode==='create'} accept=".pdf,.doc,.docx" aria-describedby="resume-hint"
            onChange={e=>{setF(e.target.files?.[0]);setError('')}}/>
        </Field>
        <p id="resume-hint" className="mt-1 text-sm break-words text-muted">{resume&&!f&&`Current file: ${resume.name}. `}PDF, DOC or DOCX up to 10 MB.</p>
      </div>}
      {k==='documents'&&<Field label="File"><input className={`${input} h-auto py-2`} type="file" accept=".pdf,.png,.jpg,.jpeg,.txt" onChange={e=>{setF(e.target.files?.[0]);setError('')}}/></Field>}
      {k==='exit'&&values[0]&&(()=>{const formAssets=all.assets.filter(a=>a.values[2]===values[0]&&a.values[6]!=='Returned');return <div className="space-y-2 rounded-xl border border-line bg-canvas p-3.5 text-xs">
        <div className="flex items-center justify-between gap-2"><strong className="text-navy">Assets for {values[0]} (managed in Asset Management)</strong><Badge value={formAssets.length?'Pending':'Returned'}/></div>
        {formAssets.length>0?<div className="space-y-1.5">{formAssets.map(a=><div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-white px-3 py-2 dark:bg-[#1B1D33]"><span><strong>{a.values[0]}</strong> · {a.values[1]}</span><Badge value={a.values[6]}/></div>)}</div>:<p className="text-muted">All assets for this employee are returned / cleared.</p>}
      </div>})()}
      {k==='payroll'&&<div className="grid gap-1 rounded-xl bg-blue-50 p-3 text-xs">
        <div className="flex flex-wrap gap-4 text-sm"><span>Gross salary: <strong>{computedValues[8]}</strong></span><span>Net salary: <strong>{computedValues[9]}</strong></span></div>
        <div className="flex flex-wrap gap-3 text-muted">
          <span>{pfEsiExempt?'PF & ESI: ₹0 (Not required for < 20 employees)':'PF & ESI active (20+ employees)'}</span>
          <span>·</span>
          <span>Standard: 8.5h/day · OT: {Math.floor(otMinutes/60)}h {otMinutes%60}m ({money(otPayFor(amount(computedValues[2]),amount(computedValues[3])))})</span>
        </div>
      </div>}
      {error&&<p role="alert" className="rounded-lg bg-rose-50 p-3 text-rose-900">{error}</p>}
      {k==='exit'&&!employee&&all.assets.some(a=>a.values[2]===values[0]&&a.values[6]!=='Returned')&&<p className="rounded-xl bg-coral-soft px-3 py-2 text-xs font-semibold text-[#B92D58]">Accept asset returns in Asset Management before you can Accept the Resignation.</p>}
      <div className="flex flex-wrap justify-end gap-2"><button className={secondary} type="button" onClick={close}>Cancel</button><button disabled={issuing||(k==='exit'&&!employee&&mode==='edit'&&all.assets.some(a=>a.values[2]===values[0]&&a.values[6]!=='Returned'))} className={primary}>{issuing?"Generating letters…":mode==='create'&&k==='leave'?'Submit request':mode==='create'&&k==='timesheets'?'Save draft':mode==='create'&&k==='exit'?'Submit resignation':!employee&&k==='exit'?'Accept the Resignation':'Save changes'}</button></div>
    </form>
  </Dialog>
}
