import { getStore, type Person } from "./store";

export const SESSION_COOKIE = "halden-person";
const DEFAULT_PERSON = "dana";

/** There are no passwords here: the cookie only says which made-up person is looking. */
export async function findPerson(id: string | undefined): Promise<Person> {
  const people = await getStore().people();
  return people.find((p) => p.id === id) ?? people.find((p) => p.id === DEFAULT_PERSON)!;
}

export function personFromRequest(request: Request) {
  const cookies = request.headers.get("cookie") ?? "";
  const value = cookies.split(/;\s*/).find((c) => c.startsWith(`${SESSION_COOKIE}=`));
  return findPerson(value?.slice(SESSION_COOKIE.length + 1));
}
