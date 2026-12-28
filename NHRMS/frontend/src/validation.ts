const digitsOnly = (value: string) => value.replace(/\D/g, "");

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function localToday() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function fieldError(label: string, raw: string, optional = false): string | undefined {
  const value = raw.trim();
  const name = label.toLowerCase();
  if (!value || value === "—") return optional ? undefined : `Enter ${label.toLowerCase()}.`;

  if (/email or employee id/.test(name)) {
    const emailValid = value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
    const idValid = /^[A-Z]{2,5}-\d{3,}$/i.test(value);
    return emailValid || idValid ? undefined : "Enter a valid email or employee ID (for example, OWN-001).";
  }
  if (name.includes("email")) {
    return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)
      ? undefined
      : `Enter a valid ${label.toLowerCase()}.`;
  }
  if (/phone|mobile|whatsapp|contact number/.test(name)) {
    const compact = value.replace(/[\s().-]/g, "");
    return /^(?:\+?91)?[6-9]\d{9}$/.test(compact)
      ? undefined
      : `Enter a valid 10-digit ${label.toLowerCase()}.`;
  }
  if (/pincode|postal code|zip code/.test(name)) {
    return /^[1-9]\d{5}$/.test(value) ? undefined : `Enter a valid 6-digit ${label.toLowerCase()}.`;
  }
  if (name === "pan" || name.includes("pan number")) {
    return /^[A-Z]{5}\d{4}[A-Z]$/.test(value.toUpperCase()) ? undefined : "PAN must contain 5 letters, 4 digits, and 1 letter.";
  }
  if (/aadhaar|aadhar/.test(name)) {
    return /^\d{12}$/.test(digitsOnly(value)) ? undefined : "Aadhaar must contain exactly 12 digits.";
  }
  if (/\buan\b/.test(name)) {
    return /^\d{12}$/.test(digitsOnly(value)) ? undefined : "UAN must contain exactly 12 digits.";
  }
  if (/ifsc/.test(name)) {
    return /^[A-Z]{4}0[A-Z0-9]{6}$/.test(value.toUpperCase()) ? undefined : "Enter a valid 11-character IFSC code.";
  }
  if (/gst/.test(name)) {
    return /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(value.toUpperCase()) ? undefined : "Enter a valid 15-character GSTIN.";
  }
  if (/\bcin\b/.test(name)) {
    return /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/.test(value.toUpperCase()) ? undefined : "Enter a valid 21-character CIN.";
  }
  if (/account number/.test(name)) {
    const account = digitsOnly(value);
    return account.length >= 6 && account.length <= 24 ? undefined : "Bank account number must contain 6 to 24 digits.";
  }
  if (/date|^from$|^to$|^start$|^end$/.test(name)) {
    if (!validDate(value)) return `Enter a valid ${label.toLowerCase()}.`;
    if (/date of birth|\bdob\b/.test(name) && value > localToday()) return "Date of birth cannot be in the future.";
    return undefined;
  }
  if (/check-in|check-out|time/.test(name)) {
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(value) ? undefined : `Enter a valid ${label.toLowerCase()} time.`;
  }
  if (/website|url|web address/.test(name)) {
    const url = /^https?:\/\//i.test(value) ? value : `https://${value}`;
    try {
      const parsed = new URL(url);
      return parsed.hostname.includes(".") ? undefined : `Enter a valid ${label.toLowerCase()}.`;
    } catch {
      return `Enter a valid ${label.toLowerCase()}.`;
    }
  }
  if (/progress|allocation|percentage|\bpercent\b/.test(name)) {
    const number = Number(value.replace("%", ""));
    return Number.isFinite(number) && number >= 0 && number <= 100 ? undefined : `${label} must be between 0 and 100.`;
  }
  if (/cgpa/.test(name)) {
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 && number <= 10 ? undefined : "CGPA must be between 0 and 10.";
  }
  if (/score|marks/.test(name)) {
    const number = Number(value.replace("%", ""));
    return Number.isFinite(number) && number >= 0 && number <= 100 ? undefined : `${label} must be between 0 and 100.`;
  }
  if (/experience|years|hours|amount|salary|gross|net pay|basic|allowance|\bpf\b|\besi\b|tax|deduction|employees|account number|billable/.test(name)) {
    if (/hours/.test(name) && /^\d+h\s*\d+m$/i.test(value)) return undefined;
    const number = Number(value.replace(/[₹,%\s,]/g, "").replace(/days?$/i, ""));
    return Number.isFinite(number) && number >= 0 ? undefined : `${label} must be a non-negative number.`;
  }
  if (/^(full name|employee name|employee|first name|last name|name|candidate|account holder name)$/.test(name) && !/^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u.test(value)) {
    return `${label} can contain letters, spaces, apostrophes, periods, and hyphens only.`;
  }
  return undefined;
}

