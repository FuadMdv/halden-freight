import { readBody, RequestError } from "@/server/http";
import { SESSION_COOKIE } from "@/server/session";
import { getStore } from "@/server/store";
import { sessionRequest } from "@/lib/requests";

/** Looks at the software as another person. There is no real sign-in here. */
export async function POST(request: Request) {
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
