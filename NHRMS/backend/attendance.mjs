import { compareFaces } from "./face.mjs";
import {
  generateRegistrationOptions,
  generateAuthenticationOptions,
  verifyRegistrationResponse,
  verifyAuthenticationResponse,
} from "@simplewebauthn/server";
import { randomUUID, createHash } from "node:crypto";
import sharp from "sharp";
import { db, transaction } from "./db.mjs";
import { read, put } from "./repository.mjs";
import { dateAt, formatWorkHours } from "../frontend/src/hrms.ts";

const origin = process.env.WEB_ORIGIN || "http://localhost:8443";
const rpID = new URL(origin).hostname;
function requireThat(ok, status = 403) {
  if (!ok) throw Object.assign(Error("Attendance request rejected"), { status });
}
async function employee(c, user) {
  if (user.role === "hr") {
    // The HR account uses the same company-scoped staff record as My Profile.
    const [[person]] = await c.execute(
      "SELECT id,name,employee_id,onboarding_id FROM employees WHERE company=? AND id='people-4' AND status<>'Inactive'",
      [user.company],
    );
    requireThat(person);
    return person;
  }
  requireThat(user.role === "employee" && user.onboardingId);
  const [[p]] = await c.execute(
    "SELECT id,name,employee_id FROM employees WHERE company=? AND onboarding_id=? AND status<>'Inactive'",
    [user.company, user.onboardingId],
  );
  requireThat(p);
  return p;
}
async function credential(c, company, id) {
  const [[key]] = await c.execute("SELECT * FROM login_passkeys WHERE company=? AND account_id=?", [
    company,
    id,
  ]);
  return (
    key && {
      id: key.credential_id.toString(),
      publicKey: new Uint8Array(key.public_key),
      counter: Number(key.sign_count),
    }
  );
}
async function verify(c, user, id, response) {
  const challenge = user.attendanceChallenge;
  delete user.attendanceChallenge;
  requireThat(challenge && challenge.id === id && challenge.until > Date.now());
  const opts = {
    response,
    expectedChallenge: challenge.value,
    expectedOrigin: origin,
    expectedRPID: rpID,
    requireUserVerification: true,
  };
  const key = await credential(c, user.company, id);
  if (key) {
    requireThat(!challenge.register && response?.id === key.id);
    const result = await verifyAuthenticationResponse({ ...opts, credential: key }).catch(
      () => null,
    );
    requireThat(result?.verified);
    await c.execute("UPDATE login_passkeys SET sign_count=? WHERE company=? AND account_id=?", [
      result.authenticationInfo.newCounter,
      user.company,
      id,
    ]);
  } else {
    requireThat(challenge.register);
    const result = await verifyRegistrationResponse(opts).catch(() => null);
    requireThat(result?.verified);
    const { credential: k } = result.registrationInfo;
    await c.execute(
      "INSERT INTO login_passkeys(company,account_id,credential_id,public_key,sign_count) VALUES(?,?,?,?,?)",
      [user.company, id, k.id, Buffer.from(k.publicKey), k.counter],
    );
  }
}

function account(user) {
  return user.role + ":" + (user.onboardingId || user.role);
}
async function makeOptions(user, id, key, label) {
  const options = key
    ? await generateAuthenticationOptions({
        rpID,
        userVerification: "required",
        allowCredentials: [{ id: key.id }],
      })
    : await generateRegistrationOptions({
        rpID,
        rpName: "NHRMS",
        userID: new Uint8Array(
          createHash("sha256")
            .update(user.company + ":" + id)
            .digest(),
        ),
        userName: label,
        userDisplayName: label,
        authenticatorSelection: {
          authenticatorAttachment: "platform",
          userVerification: "required",
        },
      });
  user.attendanceChallenge = {
    value: options.challenge,
    id: id,
    register: !key,
    until: Date.now() + 120000,
  };

  return { register: !key, options };
}
const pending = new Map();
export async function loginChallenge(user, platform, mobile) {
  const id = account(user);
  const key = await credential(db, user.company, id);
  if (!key && !platform && !mobile) return null;
  const handle = randomUUID();
  const options = await makeOptions(
    user,
    id,
    key,
    user.company + " " + (user.onboardingId || user.role),
  );
  pending.set(handle, user);
  setTimeout(() => pending.delete(handle), 120000).unref();
  return { handle, ...options };
}
export async function finishLogin(handle, response) {
  const user = pending.get(handle);
  pending.delete(handle);
  requireThat(user);
  await transaction((c) => verify(c, user, account(user), response));
  return user;
}
export function attendanceRoutes(app, connection = db, run = transaction) {
  app.post("/api/attendance/options", async (req, res) => {
    const user = req.user,
      p = await employee(connection, user),
      key = await credential(connection, user.company, account(user));
    res.json(await makeOptions(user, account(user), key, p.employee_id));
  });
  app.get("/api/attendance/:id/photo", async (req, res) => {
    const { company, role, onboardingId } = req.user;
    const [[r]] = await connection.execute(
      "SELECT v.photo,e.onboarding_id FROM attendance_verification v JOIN attendance a ON a.company=v.company AND a.id=v.attendance_id JOIN employees e ON e.company=a.company AND e.id=a.employee_ref WHERE v.company=? AND v.attendance_id=?",
      [company, req.params.id],
    );
    requireThat(r?.photo && (role !== "employee" || r.onboarding_id === onboardingId), 404);
    res.json({ photo: "data:image/jpeg;base64," + r.photo.toString("base64") });
  });
  app.post("/api/attendance/clock", async (req, res) => {
    const { method, photo, response, action } = req.body,
      user = req.user,
      { company } = user;
    requireThat(["employee", "hr"].includes(user.role) && ["camera", "passkey", "checkout"].includes(method));
    let jpeg = null;
    if (method === "camera") {
      requireThat(
        typeof photo === "string" &&
          photo.startsWith("data:image/jpeg;base64,") &&
          photo.length < 2000000,
        400,
      );
      jpeg = await sharp(Buffer.from(photo.split(",")[1], "base64"), { limitInputPixels: 4000000 })
        .resize({ width: 640, withoutEnlargement: true })
        .jpeg()
        .toBuffer()
        .catch(() => null);
      requireThat(jpeg, 400);
      const person = await employee(connection, user);
      const [[ref]] = user.role === "hr" && !person.onboarding_id
        ? await connection.execute("SELECT file_bytes AS photo FROM user_profiles WHERE company=? AND id='profile:hr'", [company])
        : await connection.execute(
            "SELECT photo FROM attendance_reference WHERE company=? AND onboarding_id=?",
            [company, person.onboarding_id || user.onboardingId],
          );
      const result = await compareFaces(ref?.photo, jpeg);
      if (result !== "match")
        return res.status(result === "unavailable" ? 503 : 422).json({ face: result });
    }
    const result = await run(async (c) => {
      const { store, revision } = await read(c, company);
      const p = await employee(c, user),
        today = dateAt();
      const existing = store.attendance.find(
        (r) => r.values[0] === p.name && r.values[1] === today,
      );
      const start = existing?.values[2],
        out = action === "checkout" || method === "checkout";
      requireThat(
        existing?.values[5] !== "On leave" &&
          (!existing || existing.values[3] === "—") &&
          out === Boolean(start && start !== "—"),
        409,
      );
      if (method === "passkey") await verify(c, user, account(user), response);
      const time = new Date().toTimeString().slice(0, 5);
      const minutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
      const elapsed = out ? Math.max(0, minutes(time) - minutes(start)) : 0;
      const row = {
        id: existing?.id || randomUUID(),
        date: today,
        values: [
          p.name,
          today,
          out ? start : time,
          out ? time : "—",
          out ? formatWorkHours(elapsed) : "—",
          out ? existing.values[5] : "Present",
        ],
      };
      await put(c, company, "attendance", row);
      if (!out)
        await c.execute(
          "INSERT INTO attendance_verification(company,attendance_id,method,photo) VALUES(?,?,?,?)",
          [company, row.id, method, jpeg],
        );
      await c.execute("UPDATE workspace SET revision=revision+1 WHERE company=?", [company]);
      return { time };
    });
    res.json(result);
  });
}
