import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { RequestError } from "./http";
import { findPerson, SESSION_COOKIE } from "./session";

/** The person looking at the current page. */
export const getViewer = async () => (await findPerson((await cookies()).get(SESSION_COOKIE)?.value)) ?? redirect("/sign-in");

/** Office screens hold rates and costs, so a driver is sent away before any data is read. */
export async function requireOffice() {
  const person = await getViewer();
  if (person.role === "driver") redirect("/my-trip");
  return person;
}

/** A wrong address shows the "Nothing here" page. Other errors stay errors. */
export const orNotFound = <T>(view: Promise<T>): Promise<T> =>
  view.catch((error) => {
    if (error instanceof RequestError) notFound();
    throw error;
  });
