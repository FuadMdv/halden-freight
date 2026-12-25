import { isDeepStrictEqual } from "node:util";
import { checkReading } from "../src/server/ai/checkReading";
import { emailReading } from "../src/server/ai/reading";
import { cases } from "./cases";

// Runs offline on recorded answers. It checks what our code does with an answer, not how good the model is.
let failed = 0;
for (const { name, email, recorded, expected } of cases) {
  const result = checkReading(emailReading.parse(recorded), email);
  const problems = Object.entries(expected.draft)
    .filter(([field, value]) => result.draft[field as keyof typeof result.draft] !== value)
    .map(([field, value]) => `${field}: expected ${value}, got ${result.draft[field as keyof typeof result.draft]}`);
  if (!isDeepStrictEqual(result.questions.map((q) => q.about), expected.questions)) {
    problems.push(`questions: expected [${expected.questions}], got [${result.questions.map((q) => q.about)}]`);
  }
  if (result.isLoadOffer !== (expected.isLoadOffer ?? true)) problems.push(`isLoadOffer: got ${result.isLoadOffer}`);
  if (problems.length) failed += 1;
  console.log(`${problems.length ? "FAIL" : "ok  "} ${name}${problems.map((p) => `\n       ${p}`).join("")}`);
}
console.log(`\n${cases.length - failed} of ${cases.length} passed`);
process.exitCode = failed ? 1 : 0;
