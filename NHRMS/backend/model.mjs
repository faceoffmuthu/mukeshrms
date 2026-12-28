import { modules } from "../frontend/src/hrms.ts";
import { readFileSync,writeFileSync } from "node:fs";
const names = {
  people: "employees",
  recruitment: "candidates",
  jobs: "job_openings",
  leave: "leave_requests",
  remote: "remote_requests",
  exit: "offboarding",
  allocation: "project_allocations",
  policies: "leave_policies",
  corrections: "attendance_corrections",
  profile: "employee_profiles",
  profiles: "user_profiles",
};
export const tables = {};
export const details =
  "designation joiningDate email phone whatsapp dob blood address address2 city pincode district state displayName requested submitted employeeNumber personKey education experience pan aadhaar bank holder account ifsc compensation status issued".split(
    " ",
  );
export const snake = (s) => s.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase());
const refs = {
  Employee: "people",
  Recruiter: "people",
  "Assigned employee": "people",
  "Project manager": "people",
  "Hiring lead": "people",
  Department: "departments",
  "Job opening": "jobs",
  Project: "projects",
  "Leave type": "policies",
};
const money = "Basic Allowances PF ESI Gross"
  .split(" ")
  .concat(["Professional tax", "Income tax", "Net pay"]);
let schema =
  "CREATE DATABASE IF NOT EXISTS nhrms CHARACTER SET utf8mb4;\nUSE nhrms;\nCREATE TABLE IF NOT EXISTS workspace(company VARCHAR(20) PRIMARY KEY, revision INT UNSIGNED NOT NULL DEFAULT 0);\n";
for (const key of [
  "departments",
  "jobs",
  "recruitment",
  "onboarding",
  "people",
  "policies",
  "projects",
  ...Object.keys(modules),
  "profiles",
]) {
  if (tables[key]) continue;
  const table = names[key] || key;
  const fields = modules[key]?.fields || [
    "Name",
    "Department",
    "Verification",
    "Setup",
    "Formalities",
    "Progress",
    "Status",
  ];
  const cols = [
    "company VARCHAR(20) NOT NULL",
    "id VARCHAR(128) NOT NULL",
    "seq BIGINT AUTO_INCREMENT UNIQUE",
    "record_date DATE",
    "recipient VARCHAR(255)",
  ];
  const fk = ["PRIMARY KEY(company,id)", "FOREIGN KEY(company) REFERENCES workspace(company)"];
  const links = [];
  function link(col, target) {
    cols.push(col + " VARCHAR(128)");
    fk.push(
      "FOREIGN KEY(company," + col + ") REFERENCES " + (names[target] || target) + "(company,id)",
    );
  }
  const mapping = fields.map((label, i) => {
    const col =
      {
        From: "start_date",
        To: "end_date",
        When: "posted_at",
        Condition: "asset_condition",
        Date: "work_date",
        Start: "start_time",
        End: "end_time",
        Role: "project_role",
        Email: key === "settings" ? "official_email" : "email",
        Access: "access_level",
        Employees: "employee_count",
        Employee: "employee_name",
        Allocation: "allocation_percent",
        Progress: "progress_percent",
      }[label] || label.toLowerCase().replace(/[^a-z0-9]+/g, "_");
    const kind = money.includes(label)
      ? "money"
      : ["Progress", "Allocation"].includes(label)
        ? "percent"
        : label === "Interview date"
          ? "interview"
          : /^(Date|Work date|Start date|End date|From|To|Issue date|Return date)$/.test(label)
            ? "date"
            : /^(Check-in|Check-out|Start|End)$/.test(label)
              ? "time"
              : /hours$|Years of experience/.test(label)
                ? "number"
                : "text";
    const type = {
      money: "DECIMAL(16,2)",
      percent: "DECIMAL(5,2)",
      date: "DATE",
      interview: "DATE",
      time: "TIME",
      number: "DECIMAL(8,2)",
      text: label === "Status" ? "VARCHAR(64)" : "TEXT",
    }[kind];
    cols.push("`" + col + "` " + type);
    if (kind === "interview") cols.push("interview_note VARCHAR(80)");
    const target = refs[label];
    if (target && key !== target && tables[target]) {
      const ref = target === "people" ? "employee_ref" : target + "_ref";
      link(ref, target);
      links.push({ ref, target, i });
    }
    return { col, kind, label };
  });
  if (["onboarding", "profiles"].includes(key)) {
    cols.push("has_details BOOLEAN DEFAULT FALSE");
    for (const name of details)
      cols.push(
        "detail_" +
          snake(name) +
          " " +
          (["requested", "submitted"].includes(name)
            ? "BOOLEAN"
            : ["joiningDate", "issued", "dob"].includes(name)
              ? "DATE"
              : "TEXT"),
      );
    link("candidate_id", "recruitment");
  }
  if (key === "people") link("onboarding_id", "onboarding");
  if (["settings","recruitment", "documents", "onboarding", "profiles"].includes(key))
    cols.push("file_name VARCHAR(512)", "mime_type VARCHAR(128)", "file_bytes LONGBLOB");
  if (key === "people")
    fk.push("UNIQUE(company,employee_id(100))", "UNIQUE(company,onboarding_id)");
  if(key==="settings")for(const asset of ["signature","seal"])cols.push(asset+"_name VARCHAR(512)",asset+"_type VARCHAR(128)",asset+"_bytes MEDIUMBLOB")
  if(key==="people"){cols.push("email VARCHAR(254)");fk.push("UNIQUE KEY employee_login_email(company,email)")}
  tables[key] = { table, mapping, links };
  schema +=
    "\nCREATE TABLE IF NOT EXISTS " +
    table +
    " (\n  " +
    cols.concat(fk).join(",\n  ") +
    "\n) ENGINE=InnoDB;\n";
}
if (process.argv.includes("--generate")) writeFileSync("schema.sql", schema+readFileSync("attendance.sql","utf8"));
