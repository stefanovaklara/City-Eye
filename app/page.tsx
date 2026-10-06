function Brand() {
  return (
    <a className="brand" href="#top" aria-label="CityEye home">
      <span className="brand-mark" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><path d="M3.5 16s4.6-8 12.5-8 12.5 8 12.5 8-4.6 8-12.5 8S3.5 16 3.5 16Z" stroke="currentColor" strokeWidth="2.4"/><circle cx="16" cy="16" r="4.1" fill="currentColor"/><path d="M16 11.9v8.2M11.9 16h8.2" stroke="white" strokeWidth="1.3" strokeLinecap="round"/></svg></span>
      <span>city<span className="brand-accent">eye</span></span>
    </a>
  );
}

function SiteHeader() {
  return (
    <header className="site-header" id="top">
      <div className="header-inner">
        <Brand />
        <nav className="main-nav" aria-label="Main navigation">
          <a href="#how-it-works">How it works</a>
          <a href="#reports">Explore reports</a>
          <a href="#about">About CityEye</a>
        </nav>
        <a className="header-cta" href="#report">Report an issue <span aria-hidden="true">↗</span></a>
      </div>
    </header>
  );
}

const reports = [
  { icon: "↗", title: "Street light out", place: "Oak & 8th Street", time: "12 min ago", tone: "gold", status: "Received" },
  { icon: "⌁", title: "Pothole on road", place: "Near Riverside Park", time: "38 min ago", tone: "coral", status: "In review" },
  { icon: "♧", title: "Overflowing bins", place: "Market Square", time: "1 hr ago", tone: "green", status: "Resolved" },
];

function CityVisual() {
  return (
    <section className="visual-wrap" id="reports" aria-label="A preview of city reports">
      <div className="visual-halo" />
      <div className="map-card">
        <div className="map-topline"><span className="live-dot" /><span>Your neighborhood</span><span className="map-menu" aria-hidden="true">•••</span></div>
        <div className="map-art" role="img" aria-label="Illustrated neighborhood map with reported problems">
          <svg viewBox="0 0 560 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <rect width="560" height="360" fill="#e8efdf" />
            <path d="M-30 99 158 147 304 119 590 175M-35 283 166 229 313 258 585 205M204-25 225 390M417-20 367 387" stroke="white" strokeWidth="31" fill="none" />
            <path d="M-30 99 158 147 304 119 590 175M-35 283 166 229 313 258 585 205M204-25 225 390M417-20 367 387" stroke="#d9dfd1" strokeWidth="2" fill="none" strokeDasharray="4 5" />
            <path d="m11 29 67-14 18 46-59 15ZM290 18l83-4 11 51-71 7ZM463 249l75-17 13 57-74 20ZM71 183l63-20 15 42-67 20Z" fill="#d0dfc7" />
            <path d="M274 181c22-20 46-25 73-17 22 7 37 22 43 44-17 27-35 40-59 43-26-8-45-28-57-70Z" fill="#c1d8b8" />
            <text x="28" y="129" fill="#98a193" fontSize="9" fontFamily="sans-serif" letterSpacing="1.4">MAPLE AVE</text>
            <text x="390" y="145" fill="#98a193" fontSize="9" fontFamily="sans-serif" letterSpacing="1.4" transform="rotate(12 390 145)">OAK STREET</text>
            <text x="246" y="286" fill="#98a193" fontSize="9" fontFamily="sans-serif" letterSpacing="1.4">RIVERSIDE WALK</text>
          </svg>
          <span className="map-pin pin-one"><span>!</span></span><span className="map-pin pin-two"><span>!</span></span><span className="map-pin pin-three"><span>✓</span></span>
          <div className="map-label"><span className="live-dot" />8 reports nearby</div>
        </div>
        <div className="map-foot"><span><strong>Maplewood</strong><br />Central District</span><span className="map-zoom">＋<i />−</span></div>
      </div>
      <div className="reports-card">
        <div className="reports-heading"><div><span className="eyebrow">Community pulse</span><h3>Reports near you</h3></div><a href="#reports" aria-label="See all reports">↗</a></div>
        <div className="report-list">{reports.map((report) => <article className="report-row" key={report.title}><span className={`report-icon ${report.tone}`} aria-hidden="true">{report.icon}</span><div className="report-copy"><strong>{report.title}</strong><span>{report.place} <i>·</i> {report.time}</span></div><span className={`status status-${report.tone}`}><i />{report.status}</span></article>)}</div>
        <a className="all-reports" href="#reports">View all neighborhood reports <span>→</span></a>
      </div>
      <div className="floating-note"><span className="note-check">✓</span><span><strong>It’s been fixed!</strong><small>Thanks for speaking up</small></span></div>
      <div className="floating-stat"><span className="stat-spark">✳</span><span><strong>1,284</strong><small>neighbors making a difference</small></span></div>
    </section>
  );
}

const recentReports = [
  { category: "Street lighting", title: "Streetlight flickering by the river", location: "Kej 13 Noemvri, Skopje", status: "Under review", tone: "gold" },
  { category: "Roads & sidewalks", title: "Uneven paving near the old bazaar", location: "Shirok Sokak, Bitola", status: "In progress", tone: "coral" },
  { category: "Waste & recycling", title: "Recycling point needs collection", location: "Hackney Road, London", status: "Resolved", tone: "green" },
];

function RecentReports() {
  return (
    <section className="recent-section" aria-labelledby="recent-reports-title">
      <div className="recent-heading">
        <div><span className="eyebrow">Neighbors keeping an eye out</span><h2 id="recent-reports-title">Recent city reports</h2></div>
        <a className="recent-link" href="#reports">Explore all reports <span aria-hidden="true">→</span></a>
      </div>
      <div className="recent-grid">
        {recentReports.map((report) => (
          <article className="recent-card" key={report.title}>
            <div className="recent-card-top"><span className={`recent-category ${report.tone}`}>{report.category}</span><span className={`recent-status status-${report.tone}`}><i />{report.status}</span></div>
            <h3>{report.title}</h3>
            <p className="recent-location"><span aria-hidden="true">⌖</span>{report.location}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
export default function Home() {
  return (
    <main>
      <SiteHeader />
      <section className="hero" id="about">
        <div className="hero-copy">
          <div className="eyebrow hero-kicker"><span className="kicker-icon">✳</span>A little care goes a long way</div>
          <h1>See something?<br /><span>Say something.</span></h1>
          <p className="hero-description">The broken streetlight. The sidewalk that needs a little love. CityEye helps you report the small things that make a big difference in your neighborhood.</p>
          <div className="hero-actions" id="report"><a className="button button-primary" href="#report">Report a Problem <span aria-hidden="true">↗</span></a><a className="button button-secondary" href="#reports"><span className="play-icon" aria-hidden="true">▷</span>Explore Reports</a></div>
          <div className="hero-proof"><div className="avatar-stack" aria-hidden="true"><span>J</span><span>M</span><span>A</span><span>+</span></div><p><strong>Good neighbors make great cities.</strong><br />Join people looking out for their block.</p></div>
        </div>
        <CityVisual />
      </section>
      <RecentReports />
      <section className="city-reach" aria-labelledby="city-reach-title">
        <div className="city-reach-copy"><span className="eyebrow">Rooted here. Ready for anywhere.</span><h2 id="city-reach-title">From Skopje to every city.</h2><p>CityEye starts with local communities and is designed to help neighbors make a difference in cities around the world.</p></div>
        <div className="city-list" aria-label="Cities CityEye is designed for"><span>Skopje</span><span>Bitola</span><span>Ohrid</span><span>London</span><span>Berlin</span><span>New York</span></div>
      </section>
      <section className="how-strip" id="how-it-works">
        <div className="how-intro"><span className="eyebrow">City care, made simple</span><h2>One small report.<br />A better block.</h2></div>
        <div className="how-step"><span className="step-number">01</span><div><h3>Spot it</h3><p>See something that could be better? Your eyes are the first step.</p></div></div>
        <div className="how-step"><span className="step-number">02</span><div><h3>Share it</h3><p>Send a quick report so the right people know where to look.</p></div></div>
        <div className="how-step"><span className="step-number">03</span><div><h3>See change</h3><p>Follow along as your community works toward a fix.</p></div></div>
      </section>
      <footer className="site-footer"><span>© 2025 CityEye</span><span>Made for the places we call home <b>♥</b></span><a href="#top">Back to top ↑</a></footer>
    </main>
  );
}
