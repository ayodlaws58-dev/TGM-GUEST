"use client";

import { useMemo } from "react";
import type { Guest, GuestStatus, Workspace } from "../../lib/guests";
import { DonutChart, ShareLegend, type DonutSegment } from "./Charts";

const STATUS_LABEL: Record<GuestStatus, string> = {
  pending_approval: "Awaiting approval",
  checked_in: "On site",
  checked_out: "Checked out",
};
const VISIBLE_ROWS = 5;
const timeFormat = new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" });

type CompanyDay = { ownerId: string; name: string; guests: Guest[]; onSite: number; checkedOut: number; pending: number };

function segmentsFor(day: CompanyDay): DonutSegment[] {
  return [
    { key: "on-site", label: "On site", value: day.onSite, className: "legend-checked" },
    { key: "checked-out", label: "Checked out", value: day.checkedOut, className: "legend-checked-out" },
    { key: "pending", label: "Awaiting approval", value: day.pending, className: "legend-pending" },
  ];
}

/** Platform view of today's check-ins: one card per company, each with its own status ring and visitor list. */
export default function CompanyBreakdown({ guests, workspaces, loading }: { guests: Guest[]; workspaces: Workspace[]; loading: boolean }) {
  const { active, quiet } = useMemo(() => {
    const names = new Map(workspaces.map((workspace) => [workspace.owner_id, workspace.company_name]));
    const byCompany = new Map<string, Guest[]>();
    for (const guest of guests) {
      const key = guest.owner_id ?? "unknown";
      byCompany.set(key, [...(byCompany.get(key) ?? []), guest]);
    }
    const days: CompanyDay[] = [...byCompany.entries()].map(([ownerId, list]) => ({
      ownerId,
      name: names.get(ownerId) ?? "Unknown company",
      guests: list,
      onSite: list.filter((guest) => guest.status === "checked_in").length,
      checkedOut: list.filter((guest) => guest.status === "checked_out").length,
      pending: list.filter((guest) => guest.status === "pending_approval").length,
    }));
    // Busiest company first; ties alphabetical so cards don't jump around on live updates.
    days.sort((a, b) => b.guests.length - a.guests.length || a.name.localeCompare(b.name));
    const quietNames = workspaces
      .filter((workspace) => !byCompany.has(workspace.owner_id))
      .map((workspace) => workspace.company_name)
      .sort((a, b) => a.localeCompare(b));
    return { active: days, quiet: quietNames };
  }, [guests, workspaces]);

  return <section className="company-breakdown" aria-label="Today's check-ins by company">
    <div className="company-breakdown-heading">
      <h2>Today&apos;s check-ins by company</h2>
      <p>{loading ? "Loading…" : `${active.length} of ${workspaces.length || active.length} compan${(workspaces.length || active.length) === 1 ? "y" : "ies"} had visitors today`}</p>
    </div>
    {!loading && active.length === 0 && <div className="panel company-empty">No company has checked in a visitor today.</div>}
    <div className="company-grid">
      {active.map((day) => {
        const segments = segmentsFor(day);
        const shown = [...day.guests]
          .sort((a, b) => (b.checked_in_at ?? b.created_at).localeCompare(a.checked_in_at ?? a.created_at))
          .slice(0, VISIBLE_ROWS);
        return <article key={day.ownerId} className="panel company-card">
          <header className="company-card-head">
            <h3 title={day.name}>{day.name}</h3>
            <span>{day.guests.length} visitor{day.guests.length === 1 ? "" : "s"}</span>
          </header>
          <div className="company-card-chart">
            <DonutChart segments={segments} centerValue={day.guests.length} centerLabel="today" />
            <ShareLegend segments={segments} />
          </div>
          <ul className="company-visitors">
            {shown.map((guest) => <li key={guest.id}>
              <span className="company-visitor-name" title={`${guest.name} → ${guest.host_name}`}><strong>{guest.name}</strong><small>to see {guest.host_name}</small></span>
              <span className="company-visitor-meta"><span className={`status-pill ${guest.status}`}><i />{STATUS_LABEL[guest.status]}</span><small>{guest.checked_in_at ? timeFormat.format(new Date(guest.checked_in_at)) : "—"}</small></span>
            </li>)}
          </ul>
          {day.guests.length > VISIBLE_ROWS && <p className="company-more">+{day.guests.length - VISIBLE_ROWS} more today</p>}
        </article>;
      })}
    </div>
    {!loading && quiet.length > 0 && <p className="company-quiet"><strong>No check-ins yet today:</strong> {quiet.join(", ")}</p>}
  </section>;
}
