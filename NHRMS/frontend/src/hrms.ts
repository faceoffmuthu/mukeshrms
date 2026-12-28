export type Role = 'owner' | 'hr' | 'employee'
import type { OnboardingDetails } from './onboarding'
export type Entry = { id: string; values: string[]; date?: string; person?: string; verification?: 'camera'|'passkey'; email?: string; logo?: File; signature?: File; seal?: File; resume?: File; onboarding?: OnboardingDetails; onboardingId?: string }
export type Module = { title: string; icon: string; description: string; fields: string[]; rows: string[][]; action?: string; tabs?: string[]; metrics?: string[] }
const m = (title:string, icon:string, description:string, fields:string, rows:string[][], action?:string, tabs?:string[], metrics?:string[]):Module => ({title,icon,description,fields:fields.split('|'),rows,action,tabs,metrics})
export const modules:Record<string,Module> = {
  people:m('Employee Management','users','Manage your employee directory, employment details and documents.','Employee ID|Name|Department|Designation|Status',[
    ['EMP-1042','Aditi Sharma','Engineering','Senior Software Engineer','Active'],['EMP-1038','Rahul Mehta','Engineering','Engineering Manager','Active'],['EMP-1061','Sneha Iyer','Product','Product Designer','On leave'],['EMP-1072','Vikram Rao','Operations','IT Operations Lead','Active'],['EMP-1084','Neha Kulkarni','People','HR Business Partner','Active'],['EMP-1095','Arjun Nair','Quality Assurance','QA Engineer','Active'],['EMP-1103','Priya Desai','Product','Product Manager','Active'],['EMP-1108','Kabir Singh','Finance','Payroll Analyst','Active'],
  ]),
  departments:m('Department and Designation','layers','Organize teams, define reporting structures and manage designations.','Department|Department head|Employees|Designation hierarchy|Status',[
    ['Engineering','Rahul Mehta','2','VP Engineering → Manager → Engineer','Active'],['Product','Priya Desai','2','Head of Product → Product Manager → Designer','Active'],['Operations','Vikram Rao','1','Operations Director → IT Lead','Active'],['People','Neha Kulkarni','1','HR Director → HR Business Partner','Active'],
  ],'Create department',['Departments','Designation hierarchy']),
  recruitment:m('Recruitment','briefcase','Manage openings, screen candidates and move interviews through the hiring pipeline.','Candidate|Job opening|Interview date|Recruiter|Email|Phone number|Years of experience|Status',[
    ['Ishaan Kapoor','Frontend Engineer','Upcoming','Neha Kulkarni','','','','Screening'],
    ['Ananya Gupta','Product Designer','Upcoming','Neha Kulkarni','','','','Interview'],
    ['Rohit Menon','DevOps Engineer','Completed','Rahul Mehta','','','','Offer'],
    ['Meera Patil','Frontend Engineer','Not scheduled','Neha Kulkarni','','','','Applied'],
  ],'Add candidate',['Pipeline','Candidates','Job openings'],['Open positions','Active candidates','Interviews']),
  jobs:m('Job openings','briefcase','Manage published jobs and hiring requirements.','Job title|Department|Location|Hiring lead|Status',[['Frontend Engineer','Engineering','Bengaluru · Hybrid','Rahul Mehta','Open'],['Product Designer','Product','Pune · Hybrid','Priya Desai','Open'],['DevOps Engineer','Operations','Remote','Vikram Rao','Open']],'Post job'),
  onboarding:m('Onboarding & Offboarding','userPlus','Track new joiners, document verification, resignations and exit clearance.','Employee|Department|Document verification|Account & asset setup|Joining formalities|Progress|Status',[['Arjun Nair','Quality Assurance','Verified','Account ready · Laptop pending','Induction scheduled','75%','In progress'],['Kabir Singh','Finance','Pending','Account requested · Asset pending','Forms pending','25%','Pending']],'Start onboarding',['Onboarding','Offboarding']),
  attendance:m('Attendance','clock','Review daily attendance and work hours.','Employee|Date|Check-in|Check-out|Hours|Status',[],'Add attendance'),
  corrections:m('Attendance corrections','clock','Review missed punches and requests to update attendance.','Employee|Date|Requested change|Reason|Status',[['Aditi Sharma','Today','09:10 check-in','Missed punch while visiting client','Pending']],'Request correction'),
  remote:m('Work from home requests','home','Submit and review requests for remote work.','Employee|Date|Reason|Status',[['Aditi Sharma','Tomorrow','Client call outside usual hours','Pending']],'Request work from home'),
  leave:m('Leave Management','calendar','Review requests, plan team availability and manage leave policies.','Employee|Leave type|From|To|Reason|Status',[['Aditi Sharma','Casual leave','Today','Today','Personal appointment','Approved'],['Sneha Iyer','Annual leave','Today','Tomorrow','Family travel','Approved'],['Arjun Nair','Sick leave','Today','Today','Medical appointment','Pending']],'Apply for leave',['Requests','Calendar','History','Leave types']),
  policies:m('Leave types','calendar','Set up company leave policies and annual allowances.','Leave type|Annual allowance|Carry forward|Status',[['Annual leave','18 days','6 days','Active'],['Casual leave','10 days','No','Active'],['Sick leave','8 days','No','Active']],'Add leave type'),
  shifts:m('Shift Management','clock','Keep working hours and team schedules organized.','Shift|Start|End|Team|Status',[['General shift','09:00','18:00','Engineering','Active'],['Support shift','13:00','22:00','Operations','Active'],['Flexible shift','10:00','19:00','Product','Active']],'Create shift'),
  holidays:m('Holiday Calendar','calendar','Plan ahead with company holidays and office closures.','Holiday|Date|Location|Type|Status',[],'Add holiday'),
  payroll:m('Payroll','wallet','Review salary structures, process monthly payroll and preview payslips.','Employee|Period|Basic|Allowances|PF|ESI|Professional tax|Income tax|Gross|Net pay|Status',[],'Generate payroll',['Payroll runs','Salary structure','Payslips']),
  projects:m('Project Management','folder','Track delivery, client projects and assigned teams in one workspace.','Project|Client|Project manager|Start date|End date|Progress|Status',[],'Create project',['Cards','Table','Allocations']),
  allocation:m('Resource Allocation','layers','Allocate team members to projects and track planned capacity.','Project|Employee|Role|Allocation|Status',[['Orbit Commerce','Aditi Sharma','Frontend Engineer','80%','Active'],['Atlas Cloud','Rahul Mehta','Project Lead','60%','Active'],['Pulse Analytics','Aditi Sharma','Technical Advisor','20%','Active'],['Pulse Analytics','Priya Desai','Product Manager','75%','Active']],'Assign project'),
  timesheets:m('Timesheets','timer','Record weekly work and review billable and non-billable hours.','Employee|Project|Work date|Task|Billable hours|Non-billable hours|Status',[],'Log time',['Weekly log','Submissions']),
  performance:m('Performance Management','trend','Track goals, technical skills, self-assessments and manager feedback.','Employee|Review cycle|Key goal|Technical rating|Self-assessment|Manager feedback|Promotion|Status',[
    ['Aditi Sharma','Current quarter','Reduce API latency by 20%','4.5 / 5','Delivered caching improvements','Strong technical ownership','Under review','In progress'],['Arjun Nair','Current quarter','Increase test coverage to 85%','4 / 5','Expanded regression suite','On track','Not proposed','Completed'],
  ],'Create appraisal',['Appraisals','Goals']),
  training:m('Training and Skills','book','Track your team’s skill matrix, certifications and learning progress.','Employee|Program or skill|Proficiency|Certification|Progress|Status',[['Aditi Sharma','AWS Solutions Architect','Advanced','AWS SAA','75%','In progress'],['Aditi Sharma','React & TypeScript','Expert','React assessment','100%','Completed'],['Vikram Rao','ISO 27001 Essentials','Intermediate','ISO 27001','100%','Completed']],'Add training',['Programs','Skill matrix','Certifications']),
  assets:m('Asset Management','box','Track equipment inventory, assignments, condition and returns.','Asset ID|Equipment|Assigned employee|Issue date|Return date|Condition|Status',[],'Add asset',['All','Available','Assigned','Return requests','Submitted','Returned','Repair']),
  documents:m('Document Management','file','Organize employee documents and review verification and access.','Document|Category|Employee|Access|Status',[['Employment agreement','Employment','Aditi Sharma','Restricted','Verified'],['PAN acknowledgement','Identity','Arjun Nair','Restricted','Pending'],['Employee handbook','Policy','Company-wide','Company-wide','Verified']],'Upload document'),
  exit:m('Exit Management','logout','Manage resignations, notice periods and final exit clearance.','Employee|Reason|Notice period|Knowledge transfer|Asset return|Settlement|Status',[['Rohan Bhat','Career opportunity','60 days','In progress','Pending','Pending','In progress']],'Submit resignation',['Requests','Clearance']),
  reports:m('Reports and Analytics','chart','Build and export workforce, attendance, payroll and utilization reports.','Report|Category|Period|Owner|Status',[['Workforce headcount','Employees','Current month','People Operations','Ready'],['Daily attendance register','Attendance','Current month','People Operations','Ready'],['Monthly salary register','Payroll','Current month','Finance','Ready'],['Project utilization','Projects','Current month','Delivery','Ready']],undefined,['All reports','Employees','Attendance','Payroll','Projects']),
  accounts:m('HR Account Management','shield','Manage HR administrator accounts and assign operating permissions.','Name|Email|Permissions|Status',[['Neha Kulkarni','neha@novaratech.example','Employees, attendance, leave, payroll','Active']],'Create HR account'),
  settings:m('Company Settings','settings','Manage your company identity, subscription and workspace settings.','Company name|Company code|Address|Subscription|HR administrators|Employees|Status|GST number|PAN|CIN|Company type|Industry|Incorporation date|Email|Phone number|Website|City|District|State|Pincode|Country',[],'Edit company'),
  preferences:m('Settings','settings','Manage your personal HR workspace preferences.','Notification preference|Time zone|Date format|Status',[['In-app notifications','Asia/Kolkata','DD/MM/YYYY','Active']],'Edit preferences'),
  profile:m('My Profile','user','View and update your own personal and employment information.','Employee ID|Name|Department|Designation|Status',[],'Edit profile'),
  notices:m('Notifications','bell','Stay up to date with announcements and workflow updates.','Notification|Category|When|Status',[['Payroll statement is ready to view','Payroll','Today','Unread'],['Reminder: update this week’s timesheet','Timesheets','Today','Unread'],['Company holiday calendar updated','Company','Recently','Read']]),
  support:m('Support','help','Get help from People Operations and keep track of your requests.','Employee|Subject|Category|Details|Status',[['Aditi Sharma','Update emergency contact','Profile','Please update the emergency contact number.','Resolved']],'Create support ticket'),
}
export type NavLink = [string,string]
type Navigation = [string,(NavLink | {label:string; children:NavLink[]})[]][]
const managementNav:Navigation = [
  ['OVERVIEW',[['dashboard','Dashboard'],['people','Employee'],['onboarding','Onboarding & Offboarding']]],
  ['OPERATIONS',[['attendance','Attendance'],['leave','Leave'],['payroll','Payroll']]],
  ['PEOPLE & ADMIN',[['assets','Asset Management'],['recruitment','Recruitment'],['training','Training and Skills']]],
]
export const nav:Record<Role,Navigation> = {
  owner:managementNav,
  hr:managementNav,
  employee:[
    ['WORKSPACE',[['dashboard','Dashboard'],['resign','Offboarding'],['myattendance','Attendance'],['apply','Leave'],['mypay','Payroll']]],
    ['PEOPLE & SUPPORT',[['myassets','Asset Management'],['mytraining','Training and Skills']]],
  ],
}
export const aliases:Record<string,string> = {myattendance:'attendance',apply:'leave',myleave:'leave',mytime:'timesheets',myprojects:'projects',mypay:'payroll',mydocs:'documents',myassets:'assets',myperformance:'performance',mytraining:'training',resign:'exit'}
export const roles = {
  owner:{title:'Company Owner', icon:'building', desc:'Company-wide insights, strategy and administration.', person:'Ananya Verma', id:'OWN-001', color:'bg-blue-50 text-blue-700'},
  hr:{title:'HR Administrator', icon:'shield', desc:'Manage people, payroll and daily HR operations.', person:'Neha Kulkarni', id:'HR-001', color:'bg-violet-50 text-violet-700'},
  employee:{title:'Employee', icon:'user', desc:'Access your attendance, leave, payslips and projects.', person:'Aditi Sharma', id:'EMP-1042', color:'bg-teal-50 text-teal-700'},
}
export const companies = {
  NOVARA:{name:'Novara Technologies', initials:'N', address:'Koramangala, Bengaluru, Karnataka', prefix:'NOV', people:modules.people.rows.map(r=>r[1])},
  INFINIT:{name:'Infinit Labs', initials:'I', address:'Hinjawadi, Pune, Maharashtra', prefix:'INF', people:['Kavya Reddy','Manish Shah','Diya Joshi','Siddharth Das','Riya Bansal','Anil Prasad','Maya Sen','Varun Sethi']},
}
export type Company = keyof typeof companies
export const dateAt = (offset=0) => {const d=new Date(); d.setDate(d.getDate()+offset); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
export const NORMAL_WORK_MINUTES = 510
export const overtimeMinutes = (checkIn:string,checkOut:string) => {
  if(!/^\d{2}:\d{2}/.test(checkIn)||!/^\d{2}:\d{2}/.test(checkOut))return 0
  const mins=(s:string)=>{const [h,m]=s.split(':').map(Number);return h*60+m}
  return Math.max(0,mins(checkOut)-mins(checkIn)-NORMAL_WORK_MINUTES)
}
export const formatWorkHours = (elapsedMinutes:number) => {
  const ot=Math.max(0,elapsedMinutes-NORMAL_WORK_MINUTES)
  return `${Math.floor(elapsedMinutes/60)}h ${elapsedMinutes%60}m${ot>0?` (OT ${Math.floor(ot/60)}h ${ot%60}m)`:''}`
}
export const monthName = new Intl.DateTimeFormat('en-IN',{month:'long',year:'numeric'}).format(new Date())
export const todayLong = new Intl.DateTimeFormat('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date())
export const weekStart = () => dateAt(-((new Date().getDay()+6)%7))
export const money = (n:number) => `₹${n.toLocaleString('en-IN')}`
export const uid = () => globalThis.crypto.randomUUID()
export type Store = Record<string,Entry[]>
export function seed(company:Company):Store {
  const c=companies[company]; const p=c.people; const first=company==='NOVARA'; const projectNames=first?['Orbit Commerce','Atlas Cloud','Pulse Analytics']:['Nimbus Studio','Vector Cloud','Prism Insights'];
  const base=Object.fromEntries(Object.entries(modules).map(([key,mod])=>[key,mod.rows.map((values,i)=>({id:`${key}-${i}`, values:values.map(v=>{
    if(v==='Today')return dateAt(); if(v==='Tomorrow')return dateAt(1); if(v==='Upcoming')return dateAt(i+2); if(first)return v;
    let result=v; companies.NOVARA.people.forEach((name,j)=>{result=result.replaceAll(name,p[j])}); ['Orbit Commerce','Atlas Cloud','Pulse Analytics'].forEach((name,j)=>{result=result.replaceAll(name,projectNames[j])}); return result.replace('novaratech.example','infinitlabs.example');
  }),date:dateAt(-i)}))])) as Store
  const set=(key:string, rows:string[][])=>{base[key]=rows.map((values,i)=>({id:`${key}-${i}`,values,date:dateAt(-i)}))}
  if(!first){
    set('people',base.people.slice(0,6).map((entry,i)=>[entry.values[0].replace('EMP','INF'),p[i],...entry.values.slice(2)]))
    set('departments',[['Engineering',p[1],'2','Lead → Engineer','Active'],['Product',p[2],'1','Lead → Designer','Active'],['Operations',p[3],'1','Director → Lead','Active'],['People',p[4],'1','Director → Business Partner','Active']])
    set('recruitment',[['Parth Mishra','Platform Engineer',dateAt(3),p[4],'','','','Interview'],['Naina Sood','UX Researcher',dateAt(5),p[4],'','','','Screening']])
    set('jobs',[['Platform Engineer','Engineering','Pune · Hybrid',p[1],'Open'],['UX Researcher','Product','Remote',p[2],'Open']])
    base.allocation=base.allocation.slice(0,3)
  }
  set('attendance',base.people.map((e,i)=>[e.values[1],dateAt(),i===0||i===2||i===5?'—':i===3?'09:32':'09:02',i===1?'17:55':'—',i===1?formatWorkHours(533):'—',i===0?'Not checked in':i===2?'On leave':i===5?'Absent':i===3?'Late':'Present']))
  const exemptPfEsi=base.people.length<20
  set('payroll',base.people.map((e,i)=>{const basic=(first?54000:51000)+i*3600,allow=22000+i*1400,pf=exemptPfEsi?0:1800,pt=200,it=3400+i*450;return [e.values[1],monthName,money(basic),money(allow),money(pf),'₹0',money(pt),money(it),money(basic+allow),money(basic+allow-pf-pt-it),i<2?'Approved':'Pending']}))
  set('projects',projectNames.map((name,i)=>[name,(first?['Mosaic Retail','Kinetic Bank','Springwell Health']:['Terra Retail','Vivid Finance','Sunwise Health'])[i],p[i===2?4:i+1],dateAt(-35+i*8),dateAt(36+i*22),['72%','46%','88%'][i],i===2?'Review':'In progress']))
  set('timesheets',[[p[0],projectNames[0],weekStart(),'Build payment flow UI','6','2','Draft'],[p[0],projectNames[2],weekStart(),'Analytics components','4','1','Draft'],[p[1],projectNames[1],weekStart(),'Sprint planning','5','2','Submitted']])
  set('assets',[['AST-240','Lenovo ThinkPad T14',p[0],dateAt(-60),'—','Excellent','Assigned'],['AST-268','Dell 27” USB-C Monitor',p[0],dateAt(-59),'—','Good','Assigned'],['AST-309','Logitech MX Keyboard','Unassigned','—','—','New','Available']])
  set('holidays',[['Company wellness day',dateAt(12),'All offices','Company holiday','Upcoming'],['Regional office holiday',dateAt(26),first?'Bengaluru':'Pune','Regional holiday','Upcoming'],['Founder’s day',dateAt(45),'All offices','Company holiday','Upcoming']])
  set('settings',[[c.name,company,c.address,'Enterprise · Active','1',String(base.people.length),'Active',...Array(14).fill('')]])
  base.profiles=[]
  return base
}
