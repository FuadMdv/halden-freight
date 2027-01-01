import { isDeepStrictEqual } from "node:util";
import { checkReading } from "../src/server/ai/checkReading";
import { emailReading } from "../src/server/ai/reading";
import { askModel } from "../src/server/ai/readBrokerEmail";
import { CASES, type EvalCase } from "./cases";
import { LIVE_CASES } from "./live-cases";
import { measureCalls } from "./measure";

// Offline by default: recorded answers show what our code does with an answer, not how good the model is.
// `npm run eval -- --live` asks Claude and needs ANTHROPIC_API_KEY.
const isLive = process.argv.includes("--live");
const cases: EvalCase[] = isLive ? [...CASES.filter((c) => !c.isOnlyRecorded), ...LIVE_CASES] : CASES;
const save = isLive ? measureCalls() : null;

const failed: string[] = [];
for (const { name, email, recorded, expected } of cases) {
  const result = checkReading(isLive ? await askModel(email) : emailReading.parse(recorded), email);
  const problems = Object.entries(expected.draft)
    .filter(([field, value]) => result.draft[field as keyof typeof result.draft] !== value)
    .map(([field, value]) => `${field}: expected ${value}, got ${result.draft[field as keyof typeof result.draft]}`);
  if (!isDeepStrictEqual(result.questions.map((q) => q.about), expected.questions)) {
    problems.push(`questions: expected [${expected.questions}], got [${result.questions.map((q) => q.about)}]`);
  }
  if (result.isLoadOffer !== (expected.isLoadOffer ?? true)) problems.push(`isLoadOffer: got ${result.isLoadOffer}`);
  if (problems.length) failed.push(name);
  console.log(`${problems.length ? "FAIL" : "ok  "} ${name}${problems.map((p) => `\n       ${p}`).join("")}`);
}
console.log(`\n${cases.length - failed.length} of ${cases.length} passed (${isLive ? "live model" : "recorded answers"})`);
await save?.({ passed: cases.length - failed.length, total: cases.length, failed });
process.exitCode = failed.length ? 1 : 0;
