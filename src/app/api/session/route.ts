import { readBody, RequestError } from "@/server/http";
import { isDemo, SESSION_COOKIE } from "@/server/session";
import { getStore } from "@/server/store";
import { sessionRequest } from "@/lib/requests";

/** Looks at the demo as another person. A company's people sign in instead. */
export async function POST(request: Request) {
  if (!isDemo()) return Response.json({ error: "Sign in with your own email." }, { status: 404 });
  try {
    const { personId } = await readBody(request, sessionRequest);
    const person = (await getStore().people()).find((p) => p.id === personId);
    if (!person) return Response.json({ error: "There is no such person." }, { status: 404 });
    return Response.json(person, { headers: { "Set-Cookie": `${SESSION_COOKIE}=${person.id}; Path=/; HttpOnly; SameSite=Lax` } });
  } catch (error) {
    const message = error instanceof RequestError ? error.message : "Choose a person.";
    return Response.json({ error: message }, { status: 400 });
  }
}
