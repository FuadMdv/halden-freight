import { companyDatabase } from "@/company/database";
import { signedInStaff } from "@/company/session";
import { getStore, type Person } from "./store";

export const SESSION_COOKIE = "halden-person";
const DEFAULT_PERSON = "dana";

/** With a company database people sign in. The public demo has no accounts, and a cookie names the made-up person. */
export const isDemo = () => companyDatabase() === null;

/** Null when nobody is signed in. */
export async function findPerson(demoId: string | undefined): Promise<Person | null> {
  if (!isDemo()) {
    const row = await signedInStaff();
    return row && ({ id: row.id, name: row.name, role: row.role, driverId: row.driver_id } as Person);
  }
  const people = await getStore().people();
  return people.find((p) => p.id === demoId) ?? people.find((p) => p.id === DEFAULT_PERSON)!;
}

export function personFromRequest(request: Request) {
  const cookies = request.headers.get("cookie") ?? "";
  const value = cookies.split(/;\s*/).find((c) => c.startsWith(`${SESSION_COOKIE}=`));
  return findPerson(value?.slice(SESSION_COOKIE.length + 1));
}
