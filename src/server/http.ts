import { z } from "zod";
import { personFromRequest } from "./session";
import type { Person, Role } from "./store";

/** An answer the person can act on. Anything else that goes wrong becomes a plain 500. */
export class RequestError extends Error {
  constructor(readonly status: 400 | 401 | 403 | 404 | 409, message: string) {
    super(message);
  }
}

export const OFFICE: Role[] = ["manager", "dispatcher"];

type Context<P> = { params: Promise<P> };
type Handler<P> = (call: { request: Request; person: Person; params: P }) => Promise<unknown>;

/** Checks the role, runs the handler, and turns known errors into JSON answers. */
export function route<P = Record<string, never>>(roles: Role[], handler: Handler<P>) {
  return async (request: Request, context: Context<P>) => {
    try {
      const person = await personFromRequest(request);
      if (!person) throw new RequestError(401, "Sign in first.");
      if (!roles.includes(person.role)) throw new RequestError(403, "Your role does not allow this.");
      return Response.json(await handler({ request, person, params: await context.params }));
    } catch (error) {
      if (error instanceof RequestError) return Response.json({ error: error.message }, { status: error.status });
      if (error instanceof z.ZodError) return Response.json({ error: error.issues[0].message }, { status: 400 });
      console.error(error);
      return Response.json({ error: "Something went wrong. Try again." }, { status: 500 });
    }
  };
}

export async function readBody<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  const body = await request.json().catch(() => {
    throw new RequestError(400, "The request is not valid JSON.");
  });
  return schema.parse(body);
}
