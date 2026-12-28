import { useEffect, useState } from "react";
import { dateAt, type Store, type Entry } from "./hrms";

export function address({ values: v }: Entry) {
  const street = v[2] || "";
  const parts = [v[16], v[17], v[18], v[19], v[20]].filter(Boolean);
  return [
    street,
    ...parts.filter(
      (p, i) => parts.indexOf(p) === i && !street.toLowerCase().includes(p.toLowerCase()),
    ),
  ]
    .filter(Boolean)
    .join(", ");
}
export default function Letterhead({ settings }: { settings: Entry }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!settings.logo) {
      setUrl("");
      return;
    }
    const src = URL.createObjectURL(settings.logo);
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [settings.logo]);
  return (
    <header className="relative mb-5 flex items-center gap-4 overflow-hidden border-b-2 border-[#4A7EC0] pb-4 pr-8">
      <span aria-hidden="true" className="pointer-events-none absolute top-0 right-0 h-10 w-2 rounded-bl-full bg-[#F0C21A]" />
      <span aria-hidden="true" className="pointer-events-none absolute top-0 right-2.5 h-7 w-1.5 rounded-bl-full bg-[#F0C21A]/80" />
      {url ? (
        <img className="h-16 w-20 shrink-0 object-contain" alt="Company logo" src={url} />
      ) : (
        <div className="grid h-14 w-16 shrink-0 place-items-center rounded-xl bg-[#F8FAFD] border border-[#E2E8F0]">
          <span className="text-sm font-black tracking-tight"><span className="text-[#4A7EC0]">L</span><span className="text-[#F0C21A]">M</span></span>
        </div>
      )}
      <div className="min-w-0 break-words">
        <h2 className="text-xl font-bold text-navy">{settings.values[0]}</h2>
        <p className="mt-1 text-sm leading-5 text-muted">{address(settings)}</p>
      </div>
    </header>
  );
}
export function offerLines(row: Entry, company: string) {
  const [name, job] = row.values;
  return [
    "Dear " + name + ",",
    "",
    "We are pleased to offer you the position of " + job + " at " + company + ".",
    "",
    "Please review the terms shared by Human Resources and confirm your acceptance by returning a signed copy of this letter.",
    "",
    "We look forward to welcoming you to our team.",
    "",
    "For " + company,
    "",
    "Authorized signatory ____________________",
    "",
    "Accepted by " + name,
    "",
    "Signature ____________________       Date ____________________",
  ];
}

export function resignationLines(row: Entry, company: string) {
  const [name, reason, relievingDate] = row.values;
  return [
    "To,",
    "Human Resources / Management,",
    company,
    "",
    "Subject: Resignation Letter",
    "",
    "Dear Sir / Madam,",
    "",
    "I am writing to formally submit my resignation from my position at " +
      company +
      (relievingDate ? ", with requested relieving date " + relievingDate : "") +
      ".",
    ...(reason ? ["", "Reason: " + reason] : []),
    "",
    "I appreciate the opportunities and support provided during my tenure and will ensure a smooth handover of my responsibilities and company assets.",
    "",
    "Sincerely,",
    name,
    "",
    "Authorized signatory ____________________",
  ];
}

export function appointmentLines(person: Entry, company: string, linked?: Entry) {
  const empName = linked?.values[0] ?? person.values[1] ?? person.values[0];
  const empId = person.values[0] || linked?.onboarding?.employeeNumber || "—";
  const designation = linked?.onboarding?.designation || person.values[3] || "Employee";
  const joiningDate = linked?.onboarding?.joiningDate || person.date || "—";
  const comp = linked?.onboarding?.compensation || "";
  return [
    "To,",
    empName,
    "",
    "Subject: Offer & Appointment for the Position of " + designation,
    "",
    "Dear " + empName + ",",
    "",
    "We are pleased to welcome you to " +
      company +
      ". This appointment letter outlines the terms and conditions of your employment with the company.",
    "",
    "Employee ID: " + empId,
    "Designation: " + designation,
    "Date of Joining: " + joiningDate,
    "Working Hours: 8.5 Hours/Day",
    ...(comp ? ["Compensation: " + comp] : []),
    "",
    "Terms & Conditions:",
    "1. Probation Period: You will be on probation for six (6) months from your date of joining.",
    "2. Confidentiality: You shall maintain strict confidentiality of all company data and intellectual property.",
    "3. Notice Period: A two (2) month written notice period applies on either side upon confirmation.",
    "",
    "For " + company,
    "",
    "Authorized signatory ____________________",
    "",
    "Accepted by " + empName,
    "",
    "Signature ____________________       Date ____________________",
  ];
}

export function relievingLines(row: Entry, company: string) {
  const [name, reason, relievingDate] = row.values;
  return [
    "To,",
    name,
    "",
    "Subject: Acceptance of Resignation and Relieving from Services",
    "",
    "Dear " + name + ",",
    "",
    "This is to formally confirm that " +
      company +
      " has accepted your resignation from the services of the company. Your relieving details are recorded as follows:",
    "",
    "Last Working Date: " + (relievingDate || "today"),
    ...(reason ? ["Reason: " + reason] : []),
    "Asset Clearance Status: All Company Assets Returned & Cleared",
    "",
    "You are relieved from all duties and responsibilities effective close of business hours on " +
      (relievingDate || "today") +
      ". We sincerely appreciate your dedication and contributions during your tenure and wish you every success in your future endeavors.",
    "",
    "For " + company,
    "",
    "Authorized signatory ____________________",
  ];
}

const LM_BLUE = "#4A7EC0";
const LM_GOLD = "#F0C21A";
const LM_NAVY = "#1A2238";
const LM_MUTED = "#5E6B82";
const LM_WATERMARK = "#F1F3F7";

function drawLmVectorLogo(doc: any, x: number, y: number, size: number, watermark = false) {
  const blue = watermark ? LM_WATERMARK : LM_BLUE;
  const gold = watermark ? LM_WATERMARK : LM_GOLD;
  const s = size / 100;
  // Outer left vertical bar
  doc.setFillColor(blue).rect(x + 8 * s, y + 18 * s, 10 * s, 64 * s, "F");
  // Top horizontal bar
  doc.setFillColor(blue).rect(x + 16 * s, y + 8 * s, 74 * s, 10 * s, "F");
  // Inner L vertical + bottom horizontal
  doc.setFillColor(blue).rect(x + 25 * s, y + 26 * s, 10 * s, 56 * s, "F");
  doc.setFillColor(blue).rect(x + 25 * s, y + 72 * s, 48 * s, 10 * s, "F");
  // Gold M
  doc.setFillColor(gold);
  doc.triangle(x + 42 * s, y + 26 * s, x + 52 * s, y + 26 * s, x + 42 * s, y + 66 * s, "F");
  doc.triangle(x + 52 * s, y + 26 * s, x + 52 * s, y + 66 * s, x + 42 * s, y + 66 * s, "F");
  doc.triangle(x + 42 * s, y + 26 * s, x + 66 * s, y + 52 * s, x + 58 * s, y + 58 * s, "F");
  doc.triangle(x + 66 * s, y + 52 * s, x + 88 * s, y + 22 * s, x + 88 * s, y + 36 * s, "F");
  doc.triangle(x + 58 * s, y + 58 * s, x + 66 * s, y + 52 * s, x + 88 * s, y + 36 * s, "F");
  doc.setFillColor(gold).rect(x + 78 * s, y + 22 * s, 10 * s, 52 * s, "F");
  if (!watermark) {
    doc.setFont("helvetica", "bold").setFontSize(Math.max(5.5, 11 * s)).setTextColor(blue);
    doc.text("LORD", x + 8 * s, y + 95 * s);
    doc.setTextColor(gold);
    doc.text("MINDS", x + 44 * s, y + 95 * s);
  }
}

function drawBrandBars(doc: any, w: number, h: number, scale = 1) {
  const bw1 = 16 * scale;
  const bw2 = 11 * scale;
  const r = 6 * scale;
  // Top-right gold stepped bars
  doc.setFillColor(LM_GOLD).roundedRect(w - bw1, -r, bw1 + r, 165 * scale, r, r, "F");
  doc.setFillColor("#F6D65B").roundedRect(w - bw1 - bw2 + 1 * scale, -r, bw2, 118 * scale, r, r, "F");
  // Bottom-left steel-blue stepped bars
  doc.setFillColor(LM_BLUE).roundedRect(-r, h - 165 * scale, bw1 + r, 165 * scale + r, r, r, "F");
  doc.setFillColor("#729DD4").roundedRect(bw1 - 1 * scale, h - 118 * scale, bw2, 118 * scale + r, r, r, "F");
}

function drawContactFooter(doc: any, settings: Entry, w: number, y: number, compact = false) {
  const safe = (s: string) => s.replaceAll("₹", "INR ").replaceAll("—", "-").replace(/[’‘]/g, "'");
  const website = safe(settings.values[15] || "lordminds.com");
  const loc = safe(
    [settings.values[16] || settings.values[17] || "Coimbatore", settings.values[18] || "TamilNadu"].filter(Boolean).join(", "),
  );
  const phone = safe(settings.values[14] || "+91 98848 12889");
  if (compact) {
    doc.setFont("helvetica", "normal").setFontSize(5.5).setTextColor(LM_MUTED);
    doc.text(`${website}  |  ${loc}  |  ${phone}`, w / 2, y, { align: "center" });
    return;
  }
  const items = [website, loc, phone];
  const colW = 152;
  const startX = w / 2 - (colW * 3) / 2;
  items.forEach((text, i) => {
    const cx = startX + i * colW + 18;
    doc.setFillColor("#EBF2FB").circle(cx, y - 3, 8, "F");
    doc.setFillColor(LM_BLUE).circle(cx, y - 3, 2.6, "F");
    doc.setFont("helvetica", "normal").setFontSize(8.5).setTextColor(LM_NAVY);
    doc.text(doc.splitTextToSize(text, colW - 34)[0] || text, cx + 14, y);
    if (i < 2) {
      doc.setDrawColor(LM_BLUE).setLineWidth(0.7).line(startX + (i + 1) * colW - 6, y - 11, startX + (i + 1) * colW - 6, y + 5);
    }
  });
}

export async function idCardPdf(settings: Entry, person: Entry, linked?: Entry) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: [220, 340] });
  const w = 220;
  const h = 340;
  const safe = (s: string) => s.replaceAll("₹", "INR ").replaceAll("—", "-").replace(/[’‘]/g, "'");

  async function toCanvas(file?: File) {
    if (!file) return undefined;
    const img = await createImageBitmap(file);
    const scale = Math.min(1, 300 / img.width, 300 / img.height);
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.width * scale));
    c.height = Math.max(1, Math.round(img.height * scale));
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    img.close();
    return c;
  }

  async function toCoverCanvas(file: File | undefined, targetW: number, targetH: number) {
    if (!file) return undefined;
    const img = await createImageBitmap(file);
    const c = document.createElement("canvas");
    c.width = targetW * 2;
    c.height = targetH * 2;
    const ctx = c.getContext("2d")!;
    const imgRatio = img.width / img.height;
    const boxRatio = targetW / targetH;
    let sx = 0,
      sy = 0,
      sw = img.width,
      sh = img.height;
    if (imgRatio > boxRatio) {
      sw = img.height * boxRatio;
      sx = (img.width - sw) / 2;
    } else {
      sh = img.width / boxRatio;
      sy = Math.max(0, (img.height - sh) * 0.2);
    }
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
    img.close();
    return c;
  }

  const photoFile = linked?.onboarding?.photo || person.onboarding?.photo;
  const [logo, photo, sig] = await Promise.all([
    toCanvas(settings.logo),
    toCoverCanvas(photoFile, w, 228),
    toCanvas(settings.signature),
  ]);

  const empName = safe(person.values[1] || linked?.values[0] || "Employee");
  const empId = safe(person.values[0] || linked?.onboarding?.employeeNumber || "EMP");
  const desig = safe(person.values[3] || linked?.onboarding?.designation || "Employee");
  const phone = safe(linked?.onboarding?.phone || person.onboarding?.phone || "—");
  const blood = safe(linked?.onboarding?.blood || person.onboarding?.blood || "—");
  const dob = safe(linked?.onboarding?.dob || person.onboarding?.dob || "—");
  const empAddr = safe(linked?.onboarding?.address || person.onboarding?.address || "—");

  // Page 1: Front (Full-bleed photo + curved LordMinds blue panel with ONLY Name, Designation, and ID)
  doc.setFillColor("#FFFFFF").rect(0, 0, w, h, "F");
  if (photo) {
    doc.addImage(photo, "PNG", 0, 0, w, 228);
  } else {
    doc.setFillColor("#EBF2FB").rect(0, 0, w, 228, "F");
    const init = empName.split(" ").slice(0, 2).map((x) => x[0] || "").join("").toUpperCase();
    doc.setFont("helvetica", "bold").setFontSize(36).setTextColor(LM_BLUE);
    doc.text(init, w / 2, 124, { align: "center" });
  }

  // Subtle top-right gold stepped bars & top-left logo over the upper area
  doc.setFillColor(LM_GOLD).roundedRect(w - 7, -3, 10, 74, 3, 3, "F");
  doc.setFillColor("#F6D65B").roundedRect(w - 12, -3, 5, 52, 2.5, 2.5, "F");
  if (logo) {
    const s = Math.min(42 / logo.width, 32 / logo.height);
    doc.addImage(logo, "PNG", 12, 10, logo.width * s, logo.height * s);
  } else {
    drawLmVectorLogo(doc, 12, 10, 32, false);
  }

  // Curved steel-blue bottom panel with gold top accent
  doc.setFillColor(LM_GOLD);
  doc.roundedRect(0, 206, 134, 24, 12, 12, "F");
  doc.setFillColor(LM_BLUE);
  doc.roundedRect(0, 210, 132, 30, 12, 12, "F");
  doc.rect(0, 224, w, h - 224, "F");

  // ONLY Name, Designation, and ID on the front
  doc.setFont("helvetica", "bold").setFontSize(16).setTextColor("#FFFFFF");
  const nameLines = doc.splitTextToSize(empName, w - 36).slice(0, 2);
  doc.text(nameLines, 18, 246);

  doc.setDrawColor("#89B0DF").setLineWidth(0.6).line(18, 294, w - 18, 294);
  doc.setFont("helvetica", "normal").setFontSize(9).setTextColor("#FFFFFF");
  doc.text(doc.splitTextToSize(desig, 116)[0] || desig, 18, 314);
  doc.setFont("helvetica", "bold").setFontSize(9).setTextColor("#FFFFFF");
  const displayId = empId.replace(/^EMP-?/i, "").trim() || empId;
  doc.text(`LM ID: ${displayId}`, w - 18, 314, { align: "right" });

  // Page 2: Back (Blood group, Phone number, Employee Address + Company details)
  doc.addPage([w, h]);
  doc.setFillColor("#FFFFFF").rect(0, 0, w, h, "F");
  drawLmVectorLogo(doc, w / 2 - 58, h / 2 - 48, 116, true);
  drawBrandBars(doc, w, h, 0.45);

  if (logo) {
    const s = Math.min(40 / logo.width, 32 / logo.height);
    doc.addImage(logo, "PNG", 14, 14, logo.width * s, logo.height * s);
  } else {
    drawLmVectorLogo(doc, 14, 12, 34, false);
  }

  doc.setFont("helvetica", "bold").setFontSize(10).setTextColor(LM_NAVY);
  doc.text("EMPLOYEE IDENTITY CARD", w / 2, 62, { align: "center" });

  const backRows: [string, string][] = [
    ["Date of Birth:", dob],
    ["Blood Group:", blood],
    ["Phone:", phone],
  ];
  backRows.forEach(([k, v], i) => {
    const y = 80 + i * 14;
    doc.setFont("helvetica", "bold").setFontSize(8).setTextColor(LM_NAVY).text(k, 22, y);
    doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(LM_MUTED).text(doc.splitTextToSize(v, 112)[0] || "—", 86, y);
  });

  doc.setFont("helvetica", "bold").setFontSize(8).setTextColor(LM_NAVY).text("Address:", 22, 123);
  doc.setFont("helvetica", "normal").setFontSize(7.5).setTextColor(LM_MUTED);
  const empAddrLines = doc.splitTextToSize(empAddr, w - 44).slice(0, 2);
  doc.text(empAddrLines, 22, 133);

  doc.setDrawColor("#DCE3F0").setLineWidth(0.5).line(22, 152, w - 22, 152);

  doc.setFont("helvetica", "bold").setFontSize(8).setTextColor(LM_NAVY).text("Registered Office:", 22, 165);
  doc.setFont("helvetica", "normal").setFontSize(7.5).setTextColor(LM_MUTED);
  doc.text(doc.splitTextToSize(safe(address(settings) || "1/1, Manoj Nagar, Kannampalayam, Coimbatore - 641402"), w - 44).slice(0, 2), 22, 175);

  doc.setDrawColor("#D3DCEB").setLineWidth(0.7).roundedRect(22, 196, w - 44, 30, 6, 6, "S");
  doc.setFont("helvetica", "italic").setFontSize(7).setTextColor(LM_NAVY);
  doc.text(`If found, please return to\n${safe(settings.values[0] || "LordMinds Private Limited")}`, w / 2, 208, { align: "center" });

  if (sig) {
    const s = Math.min(64 / sig.width, 22 / sig.height);
    doc.addImage(sig, "PNG", 24, 240, sig.width * s, sig.height * s);
  }
  doc.setDrawColor("#9BAEC7").setLineWidth(0.6).line(22, 266, 102, 266);
  doc.setFont("helvetica", "normal").setFontSize(7).setTextColor(LM_MUTED).text("Authorized Signatory", 62, 277, { align: "center" });

  // Clean QR-style verification matrix on bottom-right
  const qrX = w - 66;
  const qrY = 236;
  const cell = 4;
  doc.setDrawColor(LM_NAVY).setLineWidth(0.6).rect(qrX - 2, qrY - 2, 40, 40, "S");
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const corner = (r < 3 && c < 3) || (r < 3 && c > 5) || (r > 5 && c < 3);
      const hash = ((empId.charCodeAt((r + c) % empId.length) || 7) + r * 3 + c * 5) % 2 === 0;
      if (corner || hash) doc.setFillColor(LM_NAVY).rect(qrX + c * cell, qrY + r * cell, cell - 0.5, cell - 0.5, "F");
    }
  }

  drawContactFooter(doc, settings, w, h - 18, true);
  doc.save(`ID Card - ${empName} (${empId}).pdf`);
}

export const exitTitles = ["Experience letter", "Relieving letter"] as const;

export async function issueExitLetters(store: Store, row: Entry): Promise<Entry[]> {
  const [name, , last] = row.values;
  const people = store.people.filter(p => p.values[1] === name);
  if (people.length !== 1) throw Error("Select a unique employee from the directory.");
  const person = people[0];
  const details = person.onboarding ?? store.onboarding.find(r => r.id === person.onboardingId)?.onboarding;
  const role = person.values[3]?.trim() || details?.designation?.trim();
  const joined = details?.joiningDate;
  const valid = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
  if (!role || !joined || !valid(joined)) throw Error("Add the employee’s designation and joining date before completing offboarding.");
  if (!valid(last) || last < joined) throw Error("Set a last working date on or after the joining date.");
  const settings = store.settings[0];
  const company = settings.values[0];
  if (!company || !address(settings) || !settings.logo || !settings.signature || !settings.seal)
    throw Error("Complete the company profile with name, address, logo, authorized signature and seal before issuing letters.");
  const date = dateAt();
  const format = (value: string) => new Date(value).toLocaleDateString("en-GB", {timeZone:"UTC",day:"numeric",month:"long",year:"numeric"});
  return Promise.all(exitTitles.map(async (title, i) => {
    const lines = [
      "Date: " + format(date), "",
      i ? "Dear " + name + "," : "To whom it may concern,", "",
      i ? "We confirm that you have been relieved of your duties as " + role + " at " + company + " at the close of business on " + format(last) + "."
        : "This is to certify that " + name + " worked at " + company + " from " + format(joined) + " to " + format(last) + ". The last designation held was " + role + ".",
      "", "Employee: " + name, "Designation: " + role, "Joining date: " + format(joined),
      "Last working date: " + format(last), "",
      i ? "Thank you for your service. We wish you success in your future endeavors." : "We wish " + name + " continued success.",
      "", "For " + company, "", "Authorized signatory ____________________",
    ];
    const pdf = await buildPdf(settings, title, row, lines);
    const resume = new File([pdf.output("blob")], title + " - " + name + ".pdf", {type:"application/pdf"});
    return {id:"exit-" + i + "-" + row.id, date, values:[title, "Employment", name, "Restricted", "Verified"], resume};
  }));
}

export async function companyPdf(settings: Entry, title: string, row: Entry, lines: string[] = []) {
  const doc = await buildPdf(settings, title, row, lines);
  doc.save(title + " - " + row.values[0] + (title === "Payslip" ? " - " + row.values[1] : "") + ".pdf");
}

async function buildPdf(settings: Entry, title: string, row: Entry, lines: string[]) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = 595.28;
  const pageH = 841.89;
  const left = 54;
  const right = 541;
  const width = right - left;
  async function image(file?: File) {
    if (file) {
      const img = await createImageBitmap(file);
      const scale = Math.min(1, 400 / img.width, 250 / img.height);
      const logo = document.createElement("canvas");
      logo.width = Math.max(1, Math.round(img.width * scale));
      logo.height = Math.max(1, Math.round(img.height * scale));
      logo.getContext("2d")!.drawImage(img, 0, 0, logo.width, logo.height);
      img.close();
      return logo;
    }
  }
  const [logo, signature, seal] = await Promise.all(
    [settings.logo, settings.signature, settings.seal].map(image),
  );
  const font = (size: number, bold = false, color = LM_NAVY) =>
    doc
      .setFont("helvetica", bold ? "bold" : "normal")
      .setFontSize(size)
      .setTextColor(color);
  const safe = (s: string) => s.replaceAll("₹", "INR ").replaceAll("—", "-").replace(/[’‘]/g, "'");
  const formattedDate = new Date(dateAt()).toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  let y = 0;
  function header() {
    doc.setFillColor("#FFFFFF").rect(0, 0, pageW, pageH, "F");
    drawLmVectorLogo(doc, pageW / 2 - 115, pageH / 2 - 105, 230, true);
    drawBrandBars(doc, pageW, pageH, 1);

    if (logo) {
      const scale = Math.min(84 / logo.width, 68 / logo.height);
      const w = logo.width * scale;
      const h = logo.height * scale;
      doc.addImage(logo, "PNG", left, 38 + (68 - h) / 2, w, h);
    } else {
      drawLmVectorLogo(doc, left, 36, 72, false);
    }

    font(10, false, LM_MUTED).text(`Date: ${formattedDate}`, right, 130, { align: "right" });
    font(15, true, LM_NAVY).text(title.toUpperCase(), pageW / 2, 162, { align: "center" });
    y = 194;
  }
  header();
  function paragraph(text: string) {
    const bold = /^(Subject:|Terms & Conditions:|For |Accepted by )/.test(text);
    font(10.5, bold, LM_NAVY);
    for (const line of doc.splitTextToSize(safe(text), width)) {
      if (y > 745) {
        doc.addPage();
        header();
        font(10.5, bold, LM_NAVY);
      }
      doc.text(line, left, y);
      y += 17;
    }
  }
  function summaryRow(label: string, val: string, idx: number) {
    if (y > 740) {
      doc.addPage();
      header();
    }
    doc.setFillColor(idx % 2 === 0 ? "#F6F8FC" : "#FFFFFF").rect(left, y - 15, width, 24, "F");
    doc.setDrawColor("#DCE3F0").setLineWidth(0.5).rect(left, y - 15, width, 24, "S");
    doc.line(left + 170, y - 15, left + 170, y + 9);
    font(10, true, LM_NAVY).text(safe(label), left + 10, y);
    font(10, false, LM_NAVY).text(doc.splitTextToSize(safe(val), width - 190)[0] || safe(val), left + 180, y);
    y += 24;
  }
  function authorization() {
    if (y > 650) {
      doc.addPage();
      header();
    }
    for (const [asset, x, w, h] of [
      [signature, left, 165, 52],
      [seal, right - 95, 95, 78],
    ] as const) {
      if (!asset) continue;
      const scale = Math.min(w / asset.width, h / asset.height);
      const aw = asset.width * scale;
      const ah = asset.height * scale;
      doc.addImage(asset, "PNG", x + (w - aw) / 2, y + (h - ah) / 2, aw, ah);
    }
    doc
      .setDrawColor("#9baec7")
      .setLineWidth(0.6)
      .line(left, y + 56, left + 165, y + 56);
    font(9.5, true, LM_MUTED).text("Authorized Signatory (HR)", left, y + 71);
    y += 94;
  }
  if (title === "Payslip") {
    const v = row.values;
    paragraph("Employee: " + v[0]);
    paragraph("Pay period: " + v[1]);
    y += 15;
    const amounts = [
      ["EARNINGS", "AMOUNT"],
      ["Basic", v[2]],
      ["Allowances", v[3]],
      ["Gross pay", v[8]],
      ["DEDUCTIONS", "AMOUNT"],
      ["Provident fund", v[4]],
      ["ESI", v[5]],
      ["Professional tax", v[6]],
      ["Income tax", v[7]],
      ["Net pay", v[9]],
    ];
    amounts.forEach(([label, value], i) => {
      const heading = i === 0 || i === 4;
      const net = i === 9;
      doc
        .setFillColor(net ? LM_NAVY : heading ? "#EBF2FB" : i % 2 ? "#F6F8FC" : "#FFFFFF")
        .rect(left, y - 18, width, 30, "F");
      font(heading ? 10 : 10.5, heading || net || i === 3, net ? "#FFFFFF" : LM_NAVY).text(
        label,
        left + 12,
        y,
      );
      doc.text(safe(value), right - 12, y, { align: "right" });
      y += 30;
    });
    y += 15;
    paragraph("Status: " + v[10]);
    y += 8;
    authorization();
  } else {
    let tableIdx = 0;
    for (const line of lines) {
      const tableMatch = line.match(/^(Employee ID|Designation|Date of Joining|Working Hours|Compensation|Last Working Date|Reason|Asset Clearance Status): (.+)$/);
      if (line.startsWith("Authorized signatory")) {
        tableIdx = 0;
        authorization();
      } else if (tableMatch) {
        if (tableIdx === 0) y += 4;
        summaryRow(tableMatch[1], tableMatch[2], tableIdx++);
      } else if (line) {
        if (tableIdx > 0) {
          y += 8;
          tableIdx = 0;
        }
        paragraph(line);
      } else {
        if (tableIdx > 0) {
          y += 8;
          tableIdx = 0;
        }
        y += 9;
      }
    }
  }
  const count = doc.getNumberOfPages();
  for (let i = 1; i <= count; i++) {
    doc.setPage(i);
    drawContactFooter(doc, settings, pageW, 804, false);
    if (count > 1) {
      font(8, false, LM_MUTED).text(`${i} / ${count}`, right, 780, { align: "right" });
    }
  }
  return doc;
}

function Mark({ file, label }: { file: File; label: string }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return src ? (
    <img
      src={src}
      className={label === "Company seal" ? "size-20 object-contain" : "h-14 w-36 object-contain"}
      alt={label}
    />
  ) : null;
}
export function SignedContent({ settings, lines = [] }: { settings: Entry; lines?: string[] }) {
  const index = lines.findIndex((line) => line.startsWith("Authorized signatory"));
  return (
    <div className="whitespace-pre-line">
      {lines.slice(0, index).join("\n")}
      <div className="my-3 flex items-center justify-between gap-3">
        <div>
          {settings.signature ? (
            <Mark file={settings.signature} label="Authorized signature" />
          ) : (
            <div className="h-10" />
          )}
          <div className="border-t border-line pt-1 text-sm font-semibold">
            Authorized signatory
          </div>
        </div>
        {settings.seal && <Mark file={settings.seal} label="Company seal" />}
      </div>
      {lines.slice(index + 1).join("\n")}
    </div>
  );
}
