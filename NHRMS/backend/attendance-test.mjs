import { dateAt } from "../frontend/src/hrms.ts";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { attendanceRoutes } from "./attendance.mjs";
import { db, transaction } from "./db.mjs";
import { put, read } from "./repository.mjs";
import { initialDetails } from "../frontend/src/onboarding.ts";
const end = Error();
try {
  await transaction(async (c) => {
    const routes = {};
    const register = (url, handler) => (routes[url] = handler);
    attendanceRoutes({ get: register, post: register }, c, (fn) => fn(c));
    const user = { role: "employee", onboardingId: crypto.randomUUID(), company: "NOVARA" };
    const name = "Test " + crypto.randomUUID();
    await put(c, user.company, "onboarding", {
      id: user.onboardingId,
      values: [name, "Engineering", "", "", "", "100%", "Completed"],
      onboarding: { ...initialDetails(), requested: true },
    });
    await put(c, user.company, "people", {
      id: crypto.randomUUID(),
      values: [crypto.randomUUID(), name, "Engineering", "Engineer", "Active"],
      onboardingId: user.onboardingId,
    });
    let result;
    const call = (path, body = {}, params = {}) =>
      routes["/api/attendance/" + path](
        { user, body, params },
        {
          status(code) {
            throw Object.assign(Error("denied"), { status: code });
          },
          json: (r) => (result = r),
        },
      );
    const hr = { role: "hr", company: user.company };
    const hrRequest = (method, role = hr) => routes["/api/attendance/" + (method ? "clock" : "options")](
      { user: role, body: {method, name} }, {json: r => (result = r)}
    );
    await hrRequest();
    assert(result.options.challenge);
    await assert.rejects(hrRequest("checkout", {role:"owner", company:user.company}), {status:403});
    const initial = (await read(c, hr.company)).store;
    const hrName = initial.people.find(p => p.id === "people-4").values[1];
    const today = dateAt();
    const punch = initial.attendance.find(r => r.values[0] === hrName && r.values[1] === today);
    const id = punch?.id ?? crypto.randomUUID();
    await put(c, hr.company, "attendance", {id, values:[hrName, today, "08:00", "—", "—", "Present"]});
    await hrRequest("checkout");
    const saved = (await read(c, hr.company)).store.attendance.find(r => r.id === id);
    assert.equal(saved.values[0], hrName);
    assert.equal(saved.values[3], result.time);
    await assert.rejects(hrRequest("checkout"), {status:409});
    await call("options");
    assert(result.register && result.options.challenge);
    await assert.rejects(call("clock", { method: "passkey", response: {} }), { status: 403 });
    await assert.rejects(call("clock", { method: "camera", photo: "invalid" }), { status: 400 });
    let photo =
      "data:image/jpeg;base64," +
      (
        await sharp({ create: { width: 240, height: 200, channels: 3, background: "blue" } })
          .jpeg()
          .toBuffer()
      ).toString("base64");
    await assert.rejects(call("clock", { method: "camera", photo }), { status: 422 });
    if (!process.env.TEST_FACE) {
      console.log("Set TEST_FACE and TEST_OTHER to test actual portraits");
      throw end;
    }
    const reference = await readFile(process.env.TEST_FACE);
    await c.execute("INSERT INTO attendance_reference(company,onboarding_id,photo) VALUES(?,?,?)", [
      user.company,
      user.onboardingId,
      reference,
    ]);
    await assert.rejects(call("clock", { method: "camera", photo }), { status: 422 });
    const frame = async (file) =>
      "data:image/jpeg;base64," +
      (await sharp(file).resize(420).jpeg().toBuffer()).toString("base64");
    if (process.env.TEST_OTHER)
      await assert.rejects(
        call("clock", { method: "camera", photo: await frame(process.env.TEST_OTHER) }),
        { status: 422 },
      );
    assert(!(await read(c, user.company)).store.attendance.some((r) => r.values[0] === name));
    photo = await frame(reference);
    await call("clock", { method: "camera", photo });
    await assert.rejects(call("clock", { method: "camera", photo }), { status: 409 });
    const row = (await read(c, user.company)).store.attendance.find((r) => r.values[0] === name);
    assert.equal(row.verification, "camera");
    await call(":id/photo", {}, { id: row.id });
    assert(result.photo.startsWith("data:image/jpeg"));
    await call("clock", { method: "checkout" });
    await assert.rejects(call("clock", { method: "checkout" }), { status: 409 });
    throw end;
  });
} catch (e) {
  if (e !== end) throw e;
  console.log("Attendance tests passed and rolled back");
} finally {
  await db.end();
}
