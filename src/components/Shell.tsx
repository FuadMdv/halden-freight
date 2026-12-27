"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** `icon` is a rendered element, so a server component can pass the menu in. */
export type NavItem = { href: string; label: string; icon: ReactNode; count?: number };

type ShellProps = { company: string; mark: ReactNode; menu: NavItem[]; person: ReactNode; children: ReactNode };

/** A bar on top: the company, the pages as a row of chips, and the person. */
export function Shell({ company, mark, menu, person, children }: ShellProps) {
  const path = usePathname();
  const isOpen = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  // Today draws its own scene from edge to edge. Other pages lie on a white sheet.
  const isFull = path === "/";

  const link = ({ href, label, icon, count }: NavItem) => (
    <Link key={href} href={href} className="nav-item" title={label} aria-current={isOpen(href) ? "page" : undefined}>
      {icon}
      <span>{label}</span>
      {count ? <em>{count}</em> : null}
    </Link>
  );

  return (
    <div className="app">
      <header className="top">
        <Link className="brand" href="/"><i className="side-tile">{mark}</i><b>{company}</b></Link>
        <nav className="chips" aria-label="Pages">{menu.map(link)}</nav>
        {person}
      </header>
      <main className="main" data-full={isFull || undefined}>{isFull ? children : <div className="page">{children}</div>}</main>
      {/* On a phone the chips become a tab bar. */}
      <nav className="tabbar" aria-label="Pages">{menu.map(link)}</nav>
    </div>
  );
}
