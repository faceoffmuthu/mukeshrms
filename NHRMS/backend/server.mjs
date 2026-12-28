import {createServer} from "node:https"
import {readFileSync} from "node:fs"
import {attendanceRoutes,loginChallenge,finishLogin} from "./attendance.mjs"
import {OAuth2Client} from "google-auth-library";
import express from "express";
import { rateLimit } from "express-rate-limit";
import { db, transaction } from "./db.mjs";
import { initialize, read, put, importRows } from "./repository.mjs";
import { randomBytes } from "node:crypto";
import { companies, roles, seed, modules } from "../frontend/src/hrms.ts";
import { findEmployeeLogin, saveOnboarding } from "../frontend/src/onboarding.ts";

const env = process.env;
await initialize(db);
for (const company of Object.keys(companies))
  await transaction(async (c) => {
    const [r] = await c.execute("INSERT IGNORE INTO workspace(company) VALUES(?)", [company]);
    if (r.affectedRows) await importRows(c, company, seed(company));
  });
const app = express(),
  sessions = new Map();
app.set("trust proxy", 1);
if(env.MOBILE_BIND){
 const host=new URL(env.WEB_ORIGIN)
 if(host.protocol!=='https:'||host.hostname!==env.MOBILE_BIND.replaceAll('.','-')+'.sslip.io'||host.port!=='9443')throw Error('Invalid test origin')
 app.use((req,res,next)=>{
   if(req.headers.host!==host.host||(req.headers.origin&&req.headers.origin!==host.origin))return res.sendStatus(403)
   res.set('Permissions-Policy','camera=(self), microphone=(), publickey-credentials-get=(self), publickey-credentials-create=(self)')
   res.set('X-Frame-Options','DENY')
   next()
 })
 app.use(express.static('../frontend/dist',{dotfiles:'deny',maxAge:0}))
}
app.use(express.json({ limit: "48mb" }));
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
app.get("/api/health", async (req, res) => {
  await db.query("SELECT 1");
  res.json({ ok: true });
});
function check(test, status = 400) {
  if (!test) throw Object.assign(Error(), { status });
}
const google=new OAuth2Client()
app.get("/api/sign-in",async(req,res)=>{
 const [rows]=await db.query("SELECT company,company_name FROM settings")
 res.json({clientId:env.GOOGLE_CLIENT_ID||"",workspaces:Object.keys(companies).map(key=>({key,name:rows.find(r=>r.company===key)?.company_name||companies[key].name}))})
})
app.post("/api/login", rateLimit({ windowMs: 60000, limit: 20 }), async (req, res) => {
  const { company, role, email, password, credential } = req.body;
  check(
    Object.hasOwn(companies, company) &&
      Object.hasOwn(roles, role) &&
      ((typeof credential==="string" && credential.length>0) || (typeof email === "string" && typeof password === "string" && password)),
    401,
  );
  const user = { company, role };
  if(credential){
    check(env.GOOGLE_CLIENT_ID,503)
    const ticket=await google.verifyIdToken({idToken:credential,audience:env.GOOGLE_CLIENT_ID}).catch(()=>null)
    const claims=ticket?.getPayload()
    check(claims?.email_verified===true&&claims.email&&claims.sub,401)
    const address=claims.email.toLowerCase()
    if(role==="employee"){
      const {store}=await transaction(c=>read(c,company))
      const matches=store.onboarding.filter(r=>{
        const person=store.people.find(p=>p.onboardingId===r.id)
        return r.onboarding?.requested&&(person?.email||r.onboarding.email)?.trim().toLowerCase()===address
      })
      check(matches.length===1,401)
      user.onboardingId=matches[0].id
      check(!store.people.some(r=>r.onboardingId===user.onboardingId&&r.values[4]==="Inactive"),401)
    }else{
      const allowed=env["GOOGLE_"+role.toUpperCase()+"_"+company]
      check(allowed&&allowed.trim().toLowerCase()===address,401)
    }
  }else if (role === "employee") {
    const { store } = await transaction((c) => read(c, company));
    user.onboardingId = findEmployeeLogin(store, email, password);
    check(user.onboardingId, 401);
  } else
    check(
      email.trim().toUpperCase() === roles[role].id &&
        password === (role === "owner" ? env.ADMIN_PASSWORD : env.HR_PASSWORD),
      401,
    );
  // Password login should not trigger the platform passkey prompt. Attendance
  // still uses passkeys through its separate verification flow.
  issueSession(user,res)
})
app.post("/api/login/verify",rateLimit({windowMs:60000,limit:20}),async(req,res)=>{
 const user=await finishLogin(req.body.handle,req.body.response)
 issueSession(user,res)
})
function issueSession(user,res){
  const token = randomBytes(32).toString("hex");
  sessions.set(token, { ...user, expires: Date.now() + 28800000 });
  res.json({ token, user });
}
app.use("/api", (req, res, next) => {
  const key = req.headers.authorization?.slice(7);
  const user = sessions.get(key);
  if (!user || user.expires < Date.now()) return res.sendStatus(401);
  if (req.path === "/logout") {
    sessions.delete(key);
    return res.json({ ok: true });
  }
  req.user = user;
  next();
});
attendanceRoutes(app)
function scope(store, user) {
  if (user.role === "owner") return store;
  store.settings=store.settings.map(({id,values,logo,signature,seal})=>({id,logo,signature,seal,values:values.map((v,i)=>i<7||i>=16?v:"")}))
  if (user.role === "hr")
    return {
      ...store,
      accounts: [],
      profiles: store.profiles.filter((p) => p.id === "profile:hr"),
    };
  const join = store.onboarding.find((r) => r.id === user.onboardingId);
  const person = store.people.find((r) => r.onboardingId === user.onboardingId);
  check(join?.onboarding?.requested && person?.values[4] !== "Inactive", 403);
  const name = join.values[0];
  return Object.fromEntries(
    Object.entries(store).map(([key, rows]) => [
      key,
      rows.filter((r) => {
        if (key === "onboarding") return r === join;
        if (key === "people") return r === person;
        if (["settings", "policies", "holidays"].includes(key)) return true;
        if (!person) return false;
        if (key === "notices") return !r.person || r.person === name;
        if (key === "assets" || key === "documents") return r.values[2] === name;
        if (key === "payroll") return r.values[0] === name && r.values.at(-1) === "Approved";
        return (
          [
            "attendance",
            "leave",
            "training",
            "exit",
            "support",
            "timesheets",
            "corrections",
            "remote",
            "allocation",
          ].includes(key) && r.values[0] === name
        );
      }),
    ]),
  );
}
app.get("/api/workspace", async (req, res) => {
  const { store, revision } = await transaction((c) => read(c, req.user.company));
  res.json({ store: scope(store, req.user), revision });
});
app.patch("/api/workspace", async (req, res) => {
  const { company, role, onboardingId } = req.user;
  const revision = await transaction(async (c) => {
    const { store, revision } = await read(c, company);
    check(revision === req.body.revision, 409);
    const visible = scope(store, req.user);
    check(Array.isArray(req.body.changes) && req.body.changes.length <= 500);
    const order = { departments: 1, jobs: 2, recruitment: 3, onboarding: 4, people: 5 };
    const changes = [...req.body.changes].sort(
      ([a], [b]) => (order[a] ?? 9) - (order[b] ?? 9),
    );
    for (const [key, row] of changes) {
      check(Object.hasOwn(store, key) && typeof row.id === "string" && row.id.length <= 128);
      const old = store[key].find((r) => r.id === row.id);
      if(key==="settings"){
        check(role==="owner"&&old,403)
        check(row.values?.[0]?.trim()&&row.values[1]===company)
        for(const image of [row.logo,row.signature,row.seal])if(image){
          check(["image/png","image/jpeg","image/webp"].includes(image.type)&&typeof image.attachment==="string"&&image.attachment.startsWith("data:"+image.type+";base64,")&&image.attachment.length<2800000)
          check(Buffer.from(image.attachment.split(",")[1],"base64").length<=2097152)
        }
      }
      if (role === "hr") check(!["accounts", "settings"].includes(key), 403);
      if (key === "profiles") check(row.id === "profile:" + role && role !== "employee", 403);
      if (row.deleted) {
        check(key === "onboarding" && role !== "employee" && old?.values[6] === "Draft", 403);
        await c.execute("DELETE FROM onboarding WHERE company=? AND id=?", [company, row.id]);
        continue;
      }
      check(Array.isArray(row.values) && row.values.every((v) => typeof v === "string"));
      if (role === "employee") {
        if (key === "people" || key === "recruitment" || key === "notices") continue;
        if (key === "onboarding") {
          check(old && row.id === onboardingId, 403);
          const d = { ...old.onboarding };
          for (const k of [
            "email",
            "phone",
            "whatsapp",
            "photo",
            "dob",
            "address",
            "address2",
            "city",
            "pincode",
            "state",
            "district",
            "blood",
            "education",
            "experience",
            "pan",
            "aadhaar",
            "bank",
            "holder",
            "account",
            "ifsc",
            "displayName",
          ])
            d[k] = row.onboarding[k];
          check(
            typeof d.email === "string" &&
              d.email.includes("@") &&
              typeof d.phone === "string" &&
              d.phone.replace(/\D/g, "").length >= 7,
          );
          const values = [...old.values];
          d.email=d.email.trim().toLowerCase()
          check(!store.onboarding.some(r=>r.id!==old.id&&r.onboarding?.requested&&r.onboarding.email.trim().toLowerCase()===d.email),409)
          if (!d.issued) {
            d.submitted = row.onboarding.submitted === true;
            values[6] = d.status = d.submitted ? "In progress" : "Awaiting details";
            values[5] = d.submitted ? "75%" : "25%";
          }
          const entry = { ...old, onboarding: d, values };
          await put(c, company, key, entry);
          const person = saveOnboarding(store, company, entry).people.find(
            (p) => p.onboardingId === entry.id,
          );
          if (person) await put(c, company, "people", person);
          continue;
        }
        if (key === "assets") {
          check(
            old &&
              visible.assets.includes(old) &&
              row.values.length === old.values.length &&
              row.values.slice(0, 6).every((v, i) => v === old.values[i]) &&
              ["Return requested", "Submitted", "Repair"].includes(row.values[6]),
            403,
          );
          await put(c, company, key, row);
          continue;
        }
        check(
          key!=="attendance" && visible.people.length &&
            [
              "attendance",
              "leave",
              "exit",
              "support",
              "timesheets",
              "corrections",
              "remote",
            ].includes(key) &&
            row.values[0] === visible.people[0].values[1],
          403,
        );
        check(
          !old || (["attendance", "timesheets", "exit"].includes(key) && visible[key].includes(old)),
          403,
        );
        if (key !== "attendance")
          check(["Pending", "Draft", "Open", "Submitted", "In progress"].includes(row.values.at(-1)), 403);
      }
      if (key === "onboarding" && row.onboarding?.requested)
        check(
          !store.onboarding.some(
            (r) =>
              r.id !== row.id &&
              r.onboarding?.requested &&
              r.onboarding.email.toLowerCase() === row.onboarding.email.toLowerCase(),
          ),
          409,
        );
      if(key==="people"&&old){
        const join=store.onboarding.find(r=>r.id===row.onboardingId)
        const email=(row.email||row.onboarding?.email||'').trim().toLowerCase()
        if(email!==old.email&&email){
          check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
          check(!store.onboarding.some(r=>r.id!==row.onboardingId&&r.onboarding?.requested&&r.onboarding.email.trim().toLowerCase()===email),409)
          check(join||req.body.changes.some(([k,r])=>k==='onboarding'&&r.id===row.onboardingId),400)
          if(join&&!req.body.changes.some(([k,r])=>k==='onboarding'&&r.id===join.id))await put(c,company,'onboarding',{...join,onboarding:{...join.onboarding,email,requested:true}})
        }
      }
      if(key==="people"&&!old){
        check(row.onboardingId&&req.body.changes.some(([k,r])=>k==="onboarding"&&r.id===row.onboardingId&&r.values?.[6]==="Completed"),403)
        continue
      }
      if (key === "attendance" && old && (!row.values[2] || row.values[2] === "—")) {
        check(role === "owner" || role === "hr", 403);
        check(!row.values[3] || row.values[3] === "—", 400);
        await c.execute("DELETE FROM attendance_verification WHERE company=? AND attendance_id=?", [company, row.id]);
      }
      await put(c, company, key, row);
      if(key==="onboarding"&&row.values[6]==="Completed"){
        check(row.onboarding?.issued&&row.onboarding.designation?.trim())
        const next=saveOnboarding(store,company,row)
        const person=next.people.find(p=>p.onboardingId===row.id)
        check(person)
        await put(c,company,"people",person)
        await c.execute("INSERT IGNORE INTO attendance_reference(company,onboarding_id,photo) SELECT company,id,file_bytes FROM onboarding WHERE company=? AND id=? AND file_bytes IS NOT NULL",[company,row.id])
      }
    }
    await c.execute("UPDATE workspace SET revision=revision+1 WHERE company=?", [company]);
    return revision + 1;
  });
  res.json({ revision });
});
app.use((err, req, res, next) => {
  console.error(err.code || err.status);
  res.sendStatus(err.status || 500);
});
if(env.MOBILE_BIND){
 const options={key:readFileSync('mobile-local/mobile.key'),cert:readFileSync('mobile-local/mobile.crt'),minVersion:'TLSv1.2'}
 createServer(options,app).listen(9443,env.MOBILE_BIND,()=>console.log('Mobile test ready',env.WEB_ORIGIN))
}else app.listen(Number(env.PORT || 3100), env.HOST || "127.0.0.1", () => console.log("NHRMS API ready"));
