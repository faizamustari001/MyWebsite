"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import type { ChatGPTUser } from "./chatgpt-auth";

type Role = "admin" | "librarian" | "user";

const roleData = {
  admin: {
    label: "Admin", name: "Alex Rivera", initials: "AR", subtitle: "System administrator",
    nav: ["Overview", "Staff & roles", "Branches", "Catalog", "Analytics", "System settings"],
    title: "Library operations at a glance.", description: "Monitor people, branches, circulation, and system health.", action: "Add staff member",
    metrics: [["Active members", "3,862", "+4.1% this month"], ["Total books", "18,420", "312 added this month"], ["Monthly circulation", "8,745", "+8.2% from June"], ["Outstanding fines", "$428", "37 overdue accounts"]],
    panelTitle: "Branch performance", panelSub: "Circulation across all locations",
    rows: [["Central Library", "1,284", "3,862", "98.4%"], ["Northside Branch", "874", "2,145", "96.8%"], ["Riverside Branch", "642", "1,724", "94.2%"], ["Mobile Library", "286", "947", "91.7%"]],
    headers: ["Branch", "Active loans", "Members", "Availability"],
    sideTitle: "System activity", sideItems: [["New librarian account", "Nadia Islam - 12 min ago"], ["Catalog import complete", "248 records - 1 hr ago"], ["Monthly backup", "Completed successfully"], ["Permission update", "Central Branch - 3 hrs ago"]]
  },
  librarian: {
    label: "Librarian", name: "Nadia Islam", initials: "NI", subtitle: "Central Branch librarian",
    nav: ["Overview", "Circulation", "Catalog", "Members", "Reservations", "Fines"],
    title: "Good afternoon, Nadia.", description: "Here is today's circulation activity at Central Branch.", action: "New checkout",
    metrics: [["Checked out today", "124", "+18 from yesterday"], ["Returns today", "96", "28 still expected"], ["Reservations", "42", "11 ready for pickup"], ["Overdue books", "37", "12 reminders pending"]],
    panelTitle: "Recent loans", panelSub: "Latest checkouts and returns",
    rows: [["Maya Chen", "The Midnight Library", "Jul 24, 2026", "Due soon"], ["Omar Rahman", "Pachinko", "Jul 29, 2026", "On time"], ["Elena Silva", "The Creative Act", "Jul 19, 2026", "Overdue"], ["Noah Williams", "Tomorrow, and Tomorrow", "Aug 02, 2026", "On time"]],
    headers: ["Member", "Book", "Due date", "Status"],
    sideTitle: "Today's tasks", sideItems: [["Process reserved books", "11 items ready"], ["Review overdue accounts", "7 require attention"], ["Catalog new arrivals", "24 books waiting"], ["Shelf audit: Fiction A-F", "Due before 5:00 PM"]]
  },
  user: {
    label: "Member", name: "Maya Chen", initials: "MC", subtitle: "Library member",
    nav: ["My library", "Discover", "My books", "Reservations", "Reading history", "Account"],
    title: "Welcome back, Maya.", description: "Continue reading, explore new books, and manage your loans.", action: "Browse catalog",
    metrics: [["Books borrowed", "4", "2 due this week"], ["Reservations", "2", "1 ready for pickup"], ["Reading goal", "18 / 24", "6 books to go"], ["Reward points", "1,240", "Silver member"]],
    panelTitle: "My borrowed books", panelSub: "Track due dates and renew eligible loans",
    rows: [["The Midnight Library", "Matt Haig", "Jul 24, 2026", "Renew"], ["Pachinko", "Min Jin Lee", "Jul 29, 2026", "Renew"], ["Braiding Sweetgrass", "Robin Wall Kimmerer", "Aug 04, 2026", "Renew"], ["The Creative Act", "Rick Rubin", "Jul 19, 2026", "Overdue"]],
    headers: ["Book", "Author", "Due date", "Action"],
    sideTitle: "Recommended for you", sideItems: [["Orbital", "Samantha Harvey"], ["James", "Percival Everett"], ["The Women", "Kristin Hannah"], ["Small Things Like These", "Claire Keegan"]]
  }
} as const;

export default function DashboardClient({ authenticatedUser }: { authenticatedUser: ChatGPTUser }) {
  const [role, setRole] = useState<Role>("admin");
  const [accountRole, setAccountRole] = useState<Role | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const data = roleData[role];
  const rows = useMemo(() => data.rows.filter(row => row.join(" ").toLowerCase().includes(query.toLowerCase())), [data.rows, query]);

  function notify(message: string) { setNotice(message); window.setTimeout(() => setNotice(""), 2400); }

  useEffect(() => {
    fetch("/api/profile").then(async response => {
      if (!response.ok) throw new Error("Unable to load your account.");
      return response.json() as Promise<{ profile: { role: Role } | null }>;
    }).then(({ profile }) => {
      if (profile) { setAccountRole(profile.role); setRole(profile.role); }
    }).catch(error => setAuthError(error.message)).finally(() => setAuthLoading(false));
  }, []);

  async function completeSignup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setAuthError(""); setAuthLoading(true);
    const form = new FormData(event.currentTarget);
    const selectedRole = form.get("role") as Role;
    const response = await fetch("/api/profile", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ role: selectedRole }) });
    if (response.ok) { setAccountRole(selectedRole); setRole(selectedRole); notify("Your Northstar account is ready"); }
    else { const result = await response.json().catch(() => ({ error: "Signup failed." })); setAuthError(result.error); }
    setAuthLoading(false);
  }

  if (authLoading) return <div className="auth-page"><div className="auth-card loading-card"><span className="auth-logo">N</span><h1>Preparing your library...</h1><p>Loading your secure account.</p></div></div>;
  if (!accountRole) return <div className="auth-page"><form className="auth-card signup-card" onSubmit={completeSignup}><span className="auth-logo">N</span><p className="auth-kicker">Create your Northstar profile</p><h1>Welcome, {authenticatedUser.displayName}.</h1><p>Your ChatGPT identity is verified. Choose the dashboard you need.</p><label>Verified email<input value={authenticatedUser.email} disabled /></label><fieldset><legend>Select account role</legend><div className="role-options">{(["admin", "librarian", "user"] as Role[]).map(item => <label key={item}><input type="radio" name="role" value={item} defaultChecked={item === "user"}/><span><strong>{roleData[item].label}</strong><small>{item === "admin" ? "Manage staff, branches, and settings" : item === "librarian" ? "Run circulation and catalog operations" : "Borrow, reserve, and discover books"}</small></span></label>)}</div></fieldset>{authError && <p className="auth-error">{authError}</p>}<button className="auth-submit" type="submit">Create account</button><a className="auth-link" href="/signout-with-chatgpt?return_to=/">Use a different account</a></form></div>;

  return <main className={`app-shell role-${role}`}>
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark">N</span><span>Northstar<br/><small>Library</small></span></div>
      <nav aria-label={`${data.label} navigation`}>
        <p className="nav-label">{data.label} workspace</p>
        {data.nav.map((item, index) => <button className={`nav-item ${index === 0 ? "active" : ""}`} key={item} onClick={() => notify(`${item} opened`)}><span>{["#", "+", "B", "C", "R", "S"][index]}</span>{item}</button>)}
      </nav>
      <div className="branch-card"><span className="branch-dot"/><div><strong>{role === "user" ? "Membership active" : "Central Branch"}</strong><small>{role === "user" ? "Valid through Dec 2026" : "Open until 8:00 PM"}</small></div></div>
      <button className="profile" onClick={() => notify("Profile menu opened")}><span className="avatar">{authenticatedUser.displayName.slice(0,2).toUpperCase()}</span><span><strong>{authenticatedUser.displayName}</strong><small>{data.subtitle}</small></span><b>...</b></button>
    </aside>

    <section className="workspace">
      <header className="topbar">
        <label className="search"><span>Q</span><input value={query} onChange={e => setQuery(e.target.value)} placeholder={role === "user" ? "Search books, authors, or genres" : "Search books, members, or records"} aria-label="Search dashboard"/><kbd>Ctrl K</kbd></label>
        <div className="role-switcher" aria-label="Dashboard role"><button className="selected">{roleData[accountRole].label}</button></div>
        <div className="top-actions"><button aria-label="Notifications" onClick={() => notify("You have 3 new notifications")}>!</button><button className="primary-btn" onClick={() => notify(`${data.action} started`)}>+ {data.action}</button><a className="signout-btn" href="/signout-with-chatgpt?return_to=/">Sign out</a></div>
      </header>

      <div className="content">
        <div className="role-banner"><span>{data.label} dashboard</span><small>Role preview mode</small></div>
        <div className="welcome"><div><p className="eyebrow">Tuesday, July 21</p><h1>{data.title}</h1><p>{data.description}</p></div><button className="ghost-btn" onClick={() => notify(role === "user" ? "Library card opened" : "Report exported")}>{role === "user" ? "View library card" : "Export report"}</button></div>

        <section className="metrics" aria-label={`${data.label} statistics`}>{data.metrics.map((metric, index) => <article key={metric[0]}><div className="metric-top"><span className={`metric-icon ${["teal","blue","amber","red"][index]}`}>{["A","B","C","D"][index]}</span><span className={`trend ${index === 3 ? "down" : "up"}`}>{metric[2]}</span></div><p>{metric[0]}</p><strong>{metric[1]}</strong></article>)}</section>

        <div className="dashboard-grid">
          <section className="panel loans-panel"><div className="panel-header"><div><h2>{data.panelTitle}</h2><p>{data.panelSub}</p></div><button onClick={() => notify("Full list opened")}>View all -&gt;</button></div>
            <div className="table-wrap"><table><thead><tr>{data.headers.map(header => <th key={header}>{header}</th>)}</tr></thead><tbody>{rows.map((row, rowIndex) => <tr key={row[0]}>{row.map((cell, index) => <td key={index}>{index === 0 ? <><span className="member-avatar">{String(rowIndex + 1).padStart(2,"0")}</span><strong>{cell}</strong></> : index === 3 ? <button className={`status ${cell === "Overdue" ? "overdue" : cell === "Due soon" ? "due-soon" : "on-time"}`} onClick={() => notify(`${cell} action selected`)}>{cell}</button> : <strong>{cell}</strong>}</td>)}</tr>)}{!rows.length && <tr><td colSpan={4} className="empty">No matching records found.</td></tr>}</tbody></table></div>
          </section>

          <aside className="right-column"><section className="panel activity-panel"><div className="panel-header"><div><h2>{data.sideTitle}</h2><p>{role === "admin" ? "Latest changes across the system" : role === "librarian" ? "Priority work for your shift" : "Picked from your reading history"}</p></div></div><div className="activity-list">{data.sideItems.map((item,index) => <button key={item[0]} onClick={() => notify(`${item[0]} opened`)}><span>{String(index + 1).padStart(2,"0")}</span><div><strong>{item[0]}</strong><small>{item[1]}</small></div><b>&gt;</b></button>)}</div></section>
            <section className="quick-card"><div><span>N</span><p>Quick action</p><h3>{role === "admin" ? "Review monthly performance" : role === "librarian" ? "Scan a book to check out" : "Find your next great read"}</h3><button onClick={() => notify("Quick action opened")}>Get started -&gt;</button></div><span className="decorative-book">N</span></section>
          </aside>
        </div>
      </div>
    </section>
    {notice && <div className="toast" role="status">Done: {notice}</div>}
  </main>;
}
