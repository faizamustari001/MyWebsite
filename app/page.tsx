"use client";

import { useMemo, useState } from "react";

const loans = [
  { member: "Maya Chen", initials: "MC", book: "The Midnight Library", id: "BK-10482", due: "Jul 24, 2026", status: "Due soon" },
  { member: "Omar Rahman", initials: "OR", book: "Pachinko", id: "BK-08217", due: "Jul 29, 2026", status: "On time" },
  { member: "Elena Silva", initials: "ES", book: "The Creative Act", id: "BK-11204", due: "Jul 19, 2026", status: "Overdue" },
  { member: "Noah Williams", initials: "NW", book: "Tomorrow, and Tomorrow, and Tomorrow", id: "BK-09631", due: "Aug 02, 2026", status: "On time" },
  { member: "Priya Nair", initials: "PN", book: "Braiding Sweetgrass", id: "BK-07548", due: "Aug 04, 2026", status: "On time" },
];

const popular = [
  { rank: "01", title: "Orbital", author: "Samantha Harvey", loans: 42, tone: "navy" },
  { rank: "02", title: "James", author: "Percival Everett", loans: 38, tone: "teal" },
  { rank: "03", title: "The Women", author: "Kristin Hannah", loans: 34, tone: "ochre" },
];

export default function Home() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All loans");
  const [notice, setNotice] = useState("");

  const filtered = useMemo(() => loans.filter((loan) => {
    const matchesQuery = `${loan.member} ${loan.book} ${loan.id}`.toLowerCase().includes(query.toLowerCase());
    const matchesFilter = filter === "All loans" || (filter === "Overdue" ? loan.status === "Overdue" : loan.status !== "Overdue");
    return matchesQuery && matchesFilter;
  }), [query, filter]);

  function showNotice(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2600);
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark">N</span><span>Northstar<br /><small>Library</small></span></div>
        <nav aria-label="Primary navigation">
          <p className="nav-label">Workspace</p>
          {[["▦", "Overview"], ["▱", "Catalog"], ["⇄", "Circulation"], ["♙", "Members"]].map(([icon, label], index) => (
            <button className={`nav-item ${index === 0 ? "active" : ""}`} key={label} onClick={() => showNotice(`${label} view selected`)}><span>{icon}</span>{label}</button>
          ))}
          <p className="nav-label section-label">Manage</p>
          {[["▤", "Reservations"], ["◷", "Reports"], ["⚙", "Settings"]].map(([icon, label]) => (
            <button className="nav-item" key={label} onClick={() => showNotice(`${label} view selected`)}><span>{icon}</span>{label}</button>
          ))}
        </nav>
        <div className="branch-card">
          <span className="branch-dot" />
          <div><strong>Central Branch</strong><small>Open until 8:00 PM</small></div>
        </div>
        <button className="profile" onClick={() => showNotice("Profile menu opened")}><span className="avatar">AR</span><span><strong>Alex Rivera</strong><small>Library manager</small></span><b>•••</b></button>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <label className="search"><span>⌕</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search books, members, or ISBN" aria-label="Search library" /><kbd>⌘ K</kbd></label>
          <div className="top-actions"><button aria-label="Notifications" onClick={() => showNotice("You have 3 new notifications")}>♢<i /></button><button className="primary-btn" onClick={() => showNotice("New checkout started")}>＋ New checkout</button></div>
        </header>

        <div className="content">
          <div className="welcome"><div><p className="eyebrow">Tuesday, July 21</p><h1>Good afternoon, Alex.</h1><p>Here’s what’s happening across your library today.</p></div><button className="ghost-btn" onClick={() => showNotice("Report downloaded")}>⇩ Export report</button></div>

          <section className="metrics" aria-label="Library statistics">
            <article><div className="metric-top"><span className="metric-icon teal">▥</span><span className="trend up">↗ 8.2%</span></div><p>Books on loan</p><strong>1,284</strong><small>of 18,420 total books</small></article>
            <article><div className="metric-top"><span className="metric-icon blue">♙</span><span className="trend up">↗ 4.1%</span></div><p>Active members</p><strong>3,862</strong><small>156 joined this month</small></article>
            <article><div className="metric-top"><span className="metric-icon amber">◷</span><span className="trend neutral">24 today</span></div><p>Due this week</p><strong>184</strong><small>12 reminders pending</small></article>
            <article><div className="metric-top"><span className="metric-icon red">!</span><span className="trend down">↓ 2.3%</span></div><p>Overdue</p><strong>37</strong><small>$428.50 in outstanding fees</small></article>
          </section>

          <div className="dashboard-grid">
            <section className="panel loans-panel">
              <div className="panel-header"><div><h2>Recent loans</h2><p>Latest circulation activity</p></div><button onClick={() => showNotice("Showing all circulation records")}>View all →</button></div>
              <div className="filter-row">{["All loans", "Current", "Overdue"].map(item => <button key={item} className={filter === item ? "selected" : ""} onClick={() => setFilter(item)}>{item}</button>)}</div>
              <div className="table-wrap"><table><thead><tr><th>Member</th><th>Book</th><th>Due date</th><th>Status</th><th /></tr></thead><tbody>
                {filtered.map(loan => <tr key={loan.id}><td><span className="member-avatar">{loan.initials}</span><strong>{loan.member}</strong></td><td><strong>{loan.book}</strong><small>{loan.id}</small></td><td>{loan.due}</td><td><span className={`status ${loan.status.toLowerCase().replace(" ", "-")}`}>{loan.status}</span></td><td><button aria-label={`Open ${loan.member}'s loan`} onClick={() => showNotice(`${loan.book} record opened`)}>•••</button></td></tr>)}
                {!filtered.length && <tr><td colSpan={5} className="empty">No loans match your search.</td></tr>}
              </tbody></table></div>
            </section>

            <aside className="right-column">
              <section className="panel popular-panel"><div className="panel-header"><div><h2>Popular this month</h2><p>Most borrowed titles</p></div></div>
                <div className="popular-list">{popular.map(book => <button key={book.rank} onClick={() => showNotice(`${book.title} opened`)}><span className="rank">{book.rank}</span><span className={`book-cover ${book.tone}`}>{book.title.split(" ").map(w => w[0]).join("").slice(0,2)}</span><span className="book-info"><strong>{book.title}</strong><small>{book.author}</small><em>{book.loans} loans</em></span><b>›</b></button>)}</div>
                <button className="full-link" onClick={() => showNotice("Catalog opened")}>Explore catalog →</button>
              </section>
              <section className="quick-card"><div><span>⌁</span><p>Quick action</p><h3>Scan a book to check out</h3><button onClick={() => showNotice("Scanner is ready")}>Open scanner →</button></div><span className="decorative-book">N</span></section>
            </aside>
          </div>
        </div>
      </section>
      {notice && <div className="toast" role="status">✓ {notice}</div>}
    </main>
  );
}
