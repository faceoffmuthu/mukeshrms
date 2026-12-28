import assert from "node:assert/strict";
import { db, transaction } from "./db.mjs";
import { put, read } from "./repository.mjs";
import { initialDetails } from "../frontend/src/onboarding.ts";
const rollback = new Error("test complete");
try {
  await transaction(async (c) => {
    const file = {
      type: "application/pdf",
      name: "example.pdf",
      attachment: "data:application/pdf;base64,YWJj",
    };
    const candidate = {
      id: crypto.randomUUID(),
      values: [
        "Test",
        "Frontend Engineer",
        "",
        "Neha Kulkarni",
        "test@example.com",
        "1234567890",
        "2.5",
        "Hired",
      ],
      resume: file,
    };
    const d = {
      ...initialDetails(candidate),
      photo: { name: "photo.png", type: "image/png", attachment: "data:image/png;base64,YWJj" },
      requested: true,
      submitted: true,
      issued: "2026-12-22",
    };
    const join = {
      id: crypto.randomUUID(),
      values: ["Test", "Engineering", "Verified", "Done", "Done", "100%", "Completed"],
      onboarding: d,
    };
    const person = {
      id: crypto.randomUUID(),
      values: ["TEMP-123", "Test", "Engineering", "Frontend Engineer", "Active"],
      onboardingId: join.id,
      onboarding: d,
    };
    for (const [k, r] of [
      ["recruitment", candidate],
      ["onboarding", join],
      ["people", person],
    ])
      await put(c, "NOVARA", k, r);
    const { store } = await read(c, "NOVARA");
    assert.deepEqual(store.people[0], {...person,email:d.email});
    await assert.rejects(put(c, "INFINIT", "people", person), { code: "ER_NO_REFERENCED_ROW_2" });
    throw rollback;
  });
} catch (e) {
  if (e !== rollback) throw e;
  console.log("Attachment and company foreign key checks passed");
} finally {
  await db.end();
}

