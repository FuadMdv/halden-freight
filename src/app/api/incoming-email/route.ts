import { RequestError } from "@/server/http";
import { takeEmail } from "@/server/inbox";
import { readIncomingEmail } from "@/server/incomingEmail";

/** A broker's email from the company's mailbox. There is no session here: the signature is the key. */
export async function POST(request: Request) {
  const email = await readIncomingEmail(request);
  if (email instanceof Response) return email;
  try {
    return Response.json({ status: await takeEmail(email) });
  } catch (error) {
    if (error instanceof RequestError) return Response.json({ error: error.message }, { status: error.status });
    console.error(error);
    return Response.json({ error: "Something went wrong" }, { status: 500 });
  }
}
