"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** `icon` is a rendered element, so a server component can pass the menu in. */
export type NavItem = { href: string; label: string; icon: ReactNode; count?: number };

type ShellProps = {
  company: string;
  city: string;
  mark: ReactNode;
  /** Groups of links, with a line between them. */
  menu: NavItem[][];
  person: ReactNode;
  children: ReactNode;
};

export function Shell({ company, city, mark, menu, person, children }: ShellProps) {
  const path = usePathname();
  const isOpen = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  // The map of Today runs to the edges. Other pages have a margin and scroll.
  const isFull = path === "/";

  const link = ({ href, label, icon, count }: NavItem) => (
    <Link key={href} href={href} className="nav-item" aria-current={isOpen(href) ? "page" : undefined}>
      {icon}
      {label}
      {count ? <span>{count}</span> : null}
    </Link>
  );

  return (
    <div className="app">
      <aside className="side">
        <div className="side-block">
          <i className="side-tile">{mark}</i>
          <div><b>{company}</b><small>{city}</small></div>
        </div>
        <nav>{menu.map((group) => <div className="nav-group" key={group[0].href}>{group.map(link)}</div>)}</nav>
        {person}
      </aside>

      <header className="phone-bar">
        <div><i className="side-tile">{mark}</i><b>{company}</b></div>
        {person}
      </header>

      <main className="main" data-full={isFull || undefined}>{isFull ? children : <div className="page">{children}</div>}</main>

      {/* On a phone the menu becomes a tab bar. */}
      <nav className="tabbar">{menu.flat().map(link)}</nav>
    </div>
  );
}
