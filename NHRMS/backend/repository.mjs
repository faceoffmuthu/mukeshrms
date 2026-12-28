import { tables, details, snake } from "./model.mjs";
import { money } from "../frontend/src/hrms.ts";
import { readFileSync } from "node:fs";
export async function initialize(db) {
  for (const statement of readFileSync("schema.sql", "utf8").split(";"))
    if (statement.trim()) await db.query(statement);
}
function encode(kind, v) {
  if (kind === "text") return v;
  if (!v || v === "—") return null;
  if (kind === "interview") return /^\d{4}-/.test(v) ? v : null;
  if (kind === "money" || kind === "percent") return v.replace(/[₹,%]/g, "");
  return v;
}
function decode(field, r) {
  const value = r[field.col];
  if (value == null)
    return r.interview_note && field.kind === "interview"
      ? r.interview_note
      : ["Check-in", "Check-out", "Return date", "Issue date"].includes(field.label)
        ? "—"
        : "";
  switch (field.kind) {
    case "money":
      return money(Number(value));
    case "percent":
      return Number(value) + "%";
    case "number":
      return String(Number(value));
    case "time":
      return value.slice(0, 5);
    default:
      return String(value);
  }
}
export async function put(c, company, key, row) {
  const { table, mapping, links } = tables[key];
  if (row.values.length !== mapping.length)
    throw Object.assign(Error("Invalid " + key + " fields"), { status: 400 });
  const obj = { company, id: row.id, record_date: row.date || null, recipient: row.person ?? null };
  mapping.forEach(({ col, kind }, i) => {
    obj[col] = encode(kind, row.values[i]);
    if (kind === "interview") obj.interview_note = obj[col] ? null : row.values[i];
  });
  for (const { ref, target, i } of links) {
    const t = tables[target];
    const label = t.mapping[target === "people" ? 1 : 0].col;
    const [[parent]] = await c.execute(
      "SELECT id FROM " + t.table + " WHERE company=? AND `" + label + "`=? ORDER BY seq LIMIT 1",
      [company, row.values[i]],
    );
    obj[ref] = parent?.id ?? null;
  }
  if (key === "people") obj.onboarding_id = row.onboardingId ?? null;
  if(key==="people")obj.email=(row.onboarding?.email||row.email||"").trim().toLowerCase()||null
  const d = row.onboarding;
  if (["profiles", "onboarding"].includes(key)) {
    obj.has_details = !!d;
    obj.candidate_id = d?.candidate?.id ?? null;
    for (const name of details)
      obj["detail_" + snake(name)] =
        d?.[name] === "" && ["dob", "joiningDate", "issued"].includes(name)
          ? null
          : (d?.[name] ?? null);
  }
  if (["settings","profiles", "onboarding", "documents", "recruitment"].includes(key)) {
    const file = key==="settings"?row.logo:row.resume || d?.photo;
    obj.file_name = file?.name ?? null;
    obj.mime_type = file?.type ?? null;
    obj.file_bytes = file ? Buffer.from(file.attachment.split(",")[1], "base64") : null;
  }
  if(key==="settings")for(const asset of ["signature","seal"]){
    const file=row[asset]
    obj[asset+"_name"]=file?.name??null
    obj[asset+"_type"]=file?.type??null
    obj[asset+"_bytes"]=file?Buffer.from(file.attachment.split(",")[1],"base64"):null
  }
  const cols = Object.keys(obj).map((k) => "`" + k + "`");
  const sql =
    "INSERT INTO " +
    table +
    " (" +
    cols.join() +
    ") VALUES (" +
    cols.map(() => "?").join() +
    ") AS incoming ON DUPLICATE KEY UPDATE " +
    cols
      .slice(2)
      .map((k) => k + "=incoming." + k)
      .join();
  if (key === "people") {
    const [other] = await c.execute(
      "SELECT id FROM employees WHERE company=? AND id<>? AND (employee_id=? OR onboarding_id=?)",
      [company, row.id, obj.employee_id, obj.onboarding_id],
    );
    if (other.length) throw Object.assign(Error("Duplicate employee"), { status: 409 });
  }
  await c.execute(sql, Object.values(obj));
}
export async function read(c, company) {
  const [[{ revision }]] = await c.execute(
    "SELECT revision FROM workspace WHERE company=? FOR UPDATE",
    [company],
  );
  const store = {};
  for (const [key, { table, mapping }] of Object.entries(tables)) {
    const [rows] = await c.execute(
      "SELECT * FROM " + table + " WHERE company=? ORDER BY seq DESC",
      [company],
    );
    store[key] = rows.map((r) => {
      const row = { id: r.id, values: mapping.map((f) => decode(f, r)) };
      if (r.record_date) row.date = r.record_date;
      if (r.recipient != null) row.person = r.recipient;
      const file = r.file_bytes
        ? {
            name: r.file_name,
            type: r.mime_type,
            attachment:
              "data:" +
              (r.mime_type || "application/octet-stream") +
              ";base64," +
              r.file_bytes.toString("base64"),
          }
        : undefined;
      if (r.has_details) {
        const d = (row.onboarding = {});
        for (const name of details) {
          const v = r["detail_" + snake(name)];
          if (v != null) d[name] = ["requested", "submitted"].includes(name) ? !!v : v;
          else if (["dob", "joiningDate"].includes(name)) d[name] = "";
        }
        if (file) d.photo = file;
        if (r.candidate_id) d.candidate = store.recruitment.find((p) => p.id === r.candidate_id);
      } else if (file && key==="settings")row.logo=file; else if (file) row.resume = file;
      if(key==="settings")for(const asset of ["signature","seal"]){
        const bytes=r[asset+"_bytes"],type=r[asset+"_type"]
        if(bytes)row[asset]={name:r[asset+"_name"],type,attachment:"data:"+type+";base64,"+bytes.toString("base64")}
      }
      if(key==="people"&&r.email)row.email=r.email
      if (r.onboarding_id) {
        row.onboardingId = r.onboarding_id;
        row.onboarding = store.onboarding.find((e) => e.id === r.onboarding_id)?.onboarding;
      }
      return row;
    });
  }
  const [checks]=await c.execute("SELECT attendance_id,method FROM attendance_verification WHERE company=?",[company])
  const methods=new Map(checks.map(v=>[v.attendance_id,v.method]))
  for(const row of store.attendance)if(methods.has(row.id))row.verification=methods.get(row.id)
  return { store, revision };
}
export async function importRows(c, company, store) {
  for (const k of Object.keys(tables))
    for (const row of [...(store[k] || [])].reverse()) await put(c, company, k, row);
}
