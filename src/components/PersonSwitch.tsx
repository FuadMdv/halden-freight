"use client";

import { ChevronsUpDown } from "lucide-react";
import { useRouter } from "next/navigation";
import type { Role } from "@/server/store";
import { initialsOf } from "./marks";
import { useSend } from "./useSend";

const ROLE_NAMES: Record<Role, string> = { manager: "Manager", dispatcher: "Dispatcher", driver: "Driver" };

type PersonSwitchProps = { people: { id: string; name: string; role: Role }[]; current: string };

/** Stands in for a sign-in, so a visitor can see what each role sees. */
export function PersonSwitch({ people, current }: PersonSwitchProps) {
  const router = useRouter();
  const { send, isSending } = useSend();
  const { name, role } = people.find(({ id }) => id === current) ?? people[0];

  async function switchTo(personId: string) {
    const person = await send<{ role: Role }>("/api/session", "POST", { personId });
    if (!person) return;
    router.push(person.role === "driver" ? "/my-trip" : "/");
    router.refresh();
  }

  return (
    <label className="side-block person">
      <i className="side-tile" aria-hidden="true">{initialsOf(name)}</i>
      <span><b>{name}</b><small>{ROLE_NAMES[role]}</small></span>
      <ChevronsUpDown />
      <select aria-label="Look at the app as" value={current} disabled={isSending} onChange={(e) => switchTo(e.target.value)}>
        {people.map((person) => <option key={person.id} value={person.id}>{person.name}, {ROLE_NAMES[person.role].toLowerCase()}</option>)}
      </select>
    </label>
  );
}
