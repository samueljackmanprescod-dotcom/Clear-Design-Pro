"use client";

import { useEffect } from "react";

export default function Home() {
  useEffect(() => {
    const cleanups: Array<() => void> = [];
    const addWin = (type: string, fn: EventListenerOrEventListenerObject, opts?: AddEventListenerOptions) => {
      window.addEventListener(type, fn, opts);
      cleanups.push(() => window.removeEventListener(type, fn, opts));
    };
    let introSafety: ReturnType<typeof setTimeout> | undefined;

    const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

    /* ---------- Intro video ---------- */
    (function () {
      const KEY = "cdp_intro_seen";
      const overlay = document.getElementById("introOverlay");
      const video = document.getElementById("introVideo") as HTMLVideoElement | null;
      const skip = document.getElementById("introSkip");
      const muteBtn = document.getElementById("introMute");
      const muteLabel = document.getElementById("introMuteLabel");
      const playBtn = document.getElementById("introPlay");
      const html = document.documentElement;
      if (!overlay || !video || !playBtn) return;
      let ended = false;

      function endIntro() {
        if (ended) return;
        ended = true;
        clearTimeout(introSafety);
        try { sessionStorage.setItem(KEY, "1"); } catch {}
        overlay!.classList.add("is-hidden");
        html.classList.remove("no-scroll");
        document.body.classList.remove("no-scroll");
        try { video!.pause(); } catch {}
        setTimeout(() => { if (overlay!.parentNode) overlay!.parentNode.removeChild(overlay!); }, 700);
      }

      html.classList.add("no-scroll");
      document.body.classList.add("no-scroll");

      // Assign real sources on first visit so repeat navigation costs no bytes.
      const sources = video.getElementsByTagName("source");
      for (let i = 0; i < sources.length; i++) {
        sources[i].src = sources[i].getAttribute("data-src") || "";
      }
      video.muted = true;
      video.load();

      const attempt = video.play();
      if (attempt && typeof attempt.catch === "function") {
        attempt.catch(() => playBtn.classList.add("show"));
      }
      playBtn.addEventListener("click", () => { playBtn.classList.remove("show"); video.play(); });
      video.addEventListener("ended", endIntro);
      video.addEventListener("error", endIntro);
      introSafety = setTimeout(endIntro, 12000);
      skip?.addEventListener("click", endIntro);
      muteBtn?.addEventListener("click", () => {
        video.muted = !video.muted;
        if (!video.muted) { video.volume = 1; video.play(); }
        if (muteLabel) muteLabel.textContent = video.muted ? "Unmute" : "Mute";
      });
    })();

    /* ---------- Scroll-scrubbed hero video + text beats ---------- */
    (function () {
      const section = document.getElementById("heroScroll");
      const video = document.getElementById("heroVideo") as HTMLVideoElement | null;
      const beatC = document.getElementById("beatCenter");
      const beatR = document.getElementById("beatRight");
      const hint = document.getElementById("scrollHint");
      if (!section || !video || !beatC || !beatR) return;

      let duration = 0, ticking = false, nudged = false;

      const onMeta = () => { duration = video.duration || 0; render(); };
      video.addEventListener("loadedmetadata", onMeta);
      if (video.readyState >= 1) onMeta();

      function nudge() {
        if (nudged) return; nudged = true;
        const p = video!.play();
        if (p && p.then) p.then(() => video!.pause()).catch(() => {});
        else { try { video!.pause(); } catch {} }
      }

      function setBeat(el: HTMLElement, opacity: number, x: number, y: number) {
        el.style.opacity = String(opacity);
        el.style.transform = `translate3d(${x}px,${y}px,0)`;
        el.style.pointerEvents = opacity > 0.5 ? "auto" : "none";
      }

      function render() {
        ticking = false;
        const rect = section!.getBoundingClientRect();
        const total = section!.offsetHeight - window.innerHeight;
        const scrolled = clamp(-rect.top, 0, total);
        const p = total > 0 ? scrolled / total : 0;

        if (duration > 0) {
          const t = p * (duration - 0.05);
          if (!video!.seeking && Math.abs(t - video!.currentTime) > 0.01) {
            try { video!.currentTime = t; } catch {}
          }
        }

        const out = clamp((p - 0.16) / 0.16, 0, 1);
        setBeat(beatC!, 1 - out, 0, -50 * out);
        const inn = clamp((p - 0.26) / 0.18, 0, 1);
        setBeat(beatR!, inn, 70 * (1 - inn), 0);
        if (hint) hint.style.opacity = String(clamp(1 - p * 6, 0, 1));
      }

      const onScroll = () => { nudge(); if (!ticking) { ticking = true; requestAnimationFrame(render); } };
      addWin("scroll", onScroll, { passive: true });
      addWin("resize", onScroll);
      addWin("touchstart", nudge, { passive: true });
      render();
    })();

    /* ---------- Testimonials: scroll-driven stacked cards ---------- */
    (function () {
      const track = document.getElementById("stackScroll");
      const cardsWrap = document.getElementById("stackCards");
      if (!track || !cardsWrap) return;
      const cards = Array.from(cardsWrap.querySelectorAll<HTMLElement>(".t-card"));
      const n = cards.length;
      if (!n) return;

      track.style.height = n * 90 + 70 + "vh";
      const seg = 1 / n;
      let ticking = false;

      function render() {
        ticking = false;
        const rect = track!.getBoundingClientRect();
        const total = track!.offsetHeight - window.innerHeight;
        const p = total > 0 ? clamp(-rect.top / total, 0, 1) : 0;

        for (let i = 0; i < n; i++) {
          const exit = clamp((p - i * seg) / seg, 0, 1);
          let depth = 0;
          for (let j = 0; j < i; j++) depth += 1 - clamp((p - j * seg) / seg, 0, 1);
          const restY = depth * 16;
          const scale = Math.max(0.86, 1 - depth * 0.05);
          const y = restY - exit * 560;
          const rot = exit * (i % 2 === 0 ? -7 : 7);
          const opacity = 1 - clamp((exit - 0.7) / 0.3, 0, 1);
          const card = cards[i];
          card.style.transform = `translate3d(0,${y}px,0) scale(${scale}) rotate(${rot}deg)`;
          card.style.opacity = String(opacity);
          card.style.zIndex = String(Math.round(1000 - depth * 10));
        }
      }

      const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(render); } };
      addWin("scroll", onScroll, { passive: true });
      addWin("resize", onScroll);
      render();
    })();

    /* ---------- Interactive 3D tilt on work cards ---------- */
    (function () {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const cards = document.querySelectorAll<HTMLElement>(".work-card");
      cards.forEach((card) => {
        card.addEventListener("mousemove", (e) => {
          const r = card.getBoundingClientRect();
          const x = e.clientX - r.left;
          const y = e.clientY - r.top;
          const rotateX = ((y - r.height / 2) / (r.height / 2)) * -8;
          const rotateY = ((x - r.width / 2) / (r.width / 2)) * 8;
          card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.05,1.05,1.05)`;
          card.style.transition = "transform 0.1s ease-out";
        });
        card.addEventListener("mouseleave", () => {
          card.style.transform = "perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)";
          card.style.transition = "transform 0.4s ease-in-out";
        });
      });
    })();

    /* ---------- Nav: scroll border + mobile menu ---------- */
    (function () {
      const nav = document.getElementById("nav");
      const toggle = document.getElementById("navToggle");
      const links = document.getElementById("navLinks");
      if (nav) {
        const onScroll = () => {
          if (window.scrollY > 8) nav.classList.add("scrolled");
          else nav.classList.remove("scrolled");
        };
        addWin("scroll", onScroll, { passive: true });
      }
      toggle?.addEventListener("click", () => links?.classList.toggle("open"));
      links?.addEventListener("click", (e) => {
        if ((e.target as HTMLElement).tagName === "A") links.classList.remove("open");
      });
    })();

    /* ---------- Contact form (emails submissions via FormSubmit) ---------- */
    (function () {
      const form = document.getElementById("contactForm") as HTMLFormElement | null;
      if (!form) return;
      const btn = document.getElementById("cfSubmit") as HTMLButtonElement | null;
      const status = document.getElementById("cfStatus");
      const ENDPOINT = "https://formsubmit.co/ajax/samueljackmanprescod@gmail.com";

      const setStatus = (msg: string, kind?: string) => {
        if (!status) return;
        status.textContent = msg;
        status.className = "cf-status" + (kind ? " " + kind : "");
      };

      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const honey = form.querySelector<HTMLInputElement>(".cf-honey");
        if (honey && honey.value) return;
        if (!form.checkValidity()) { form.reportValidity(); return; }
        if (!btn) return;

        btn.disabled = true;
        const original = btn.textContent || "Book a Strategy Call";
        btn.textContent = "Sending…";
        setStatus("", "");

        fetch(ENDPOINT, {
          method: "POST",
          headers: { Accept: "application/json" },
          body: new FormData(form),
        })
          .then((r) => r.json().catch(() => ({})))
          .then((data) => {
            if (data && (data.success === "true" || data.success === true)) {
              form.reset();
              setStatus("Thanks — your request is in. We'll be in touch shortly.", "ok");
              btn.textContent = "Request sent ✓";
            } else {
              setStatus((data && data.message) || "Something went wrong. Please email samueljackmanprescod@gmail.com directly.", "err");
              btn.disabled = false;
              btn.textContent = original;
            }
          })
          .catch(() => {
            setStatus("Network error. Please email samueljackmanprescod@gmail.com directly.", "err");
            btn.disabled = false;
            btn.textContent = original;
          });
      });
    })();

    return () => {
      cleanups.forEach((fn) => fn());
      clearTimeout(introSafety);
    };
  }, []);

  return (
    <>
      {/* Intro video overlay */}
      <div className="intro-overlay" id="introOverlay" role="dialog" aria-label="Intro video">
        <video className="intro-video" id="introVideo" muted playsInline preload="auto" poster="/assets/cdp-intro-poster.jpg">
          <source data-src="/assets/cdp-intro-720.mp4" type="video/mp4" media="(max-width: 768px)" />
          <source data-src="/assets/cdp-intro.mp4" type="video/mp4" />
        </video>
        <div className="intro-play" id="introPlay" aria-label="Play intro"><span></span></div>
        <div className="intro-controls">
          <button className="intro-btn" id="introMute" aria-label="Unmute">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
              <line x1="23" y1="9" x2="17" y2="15"></line>
              <line x1="17" y1="9" x2="23" y2="15"></line>
            </svg>
            <span id="introMuteLabel">Unmute</span>
          </button>
          <button className="intro-btn" id="introSkip" aria-label="Skip intro">Skip intro →</button>
        </div>
      </div>

      {/* Announcement banner */}
      <div className="banner" id="banner">
        <span>Now booking new projects across North America — <a href="#contact">Book a free strategy call →</a></span>
        <button
          className="close"
          aria-label="Dismiss"
          onClick={(e) => {
            const b = (e.currentTarget.closest(".banner") as HTMLElement | null);
            if (b) b.style.display = "none";
          }}
        >
          ×
        </button>
      </div>

      {/* Navigation */}
      <header className="nav" id="nav">
        <div className="container nav-inner">
          <a href="#" className="wordmark"><b>CLEAR</b>DESIGN</a>
          <nav>
            <ul className="nav-links" id="navLinks">
              <li><a href="#services">Services</a></li>
              <li><a href="#work">Work</a></li>
              <li><a href="#pricing">Pricing</a></li>
              <li><a href="#contact">Contact</a></li>
            </ul>
          </nav>
          <div className="nav-right">
            <a href="#contact" className="btn btn-ghost">Contact</a>
            <a href="#contact" className="btn btn-primary">Get Started</a>
            <button className="nav-toggle" id="navToggle" aria-label="Menu">☰</button>
          </div>
        </div>
      </header>

      {/* Hero: scroll-scrubbed video with a two-beat narrative */}
      <section className="hero-scroll" id="heroScroll">
        <div className="hero-stage">
          <video className="hero-video" id="heroVideo" muted playsInline preload="auto" poster="/assets/hero-bg-poster.jpg">
            <source src="/assets/hero-scrub-720.mp4" type="video/mp4" media="(max-width: 768px)" />
            <source src="/assets/hero-scrub.mp4" type="video/mp4" />
          </video>
          <div className="hero-scrim"></div>

          <div className="hero-beats">
            <div className="beat beat-center" id="beatCenter">
              <div className="beat-wrap"><div className="beat-content">
                <p className="eyebrow">Toronto&apos;s Premier Web Agency</p>
                <h1>Websites Designed To <span className="accent">Generate Leads</span>, Build Trust &amp; Grow Your Business</h1>
                <p className="lead">Custom websites that attract, engage, and convert visitors into long-term customers.</p>
                <div className="hero-cta">
                  <a href="#contact" className="btn btn-primary">Start a Project</a>
                  <a href="#work" className="btn btn-outline">View Our Work</a>
                </div>
              </div></div>
            </div>

            <div className="beat beat-right" id="beatRight">
              <div className="beat-wrap"><div className="beat-content">
                <p className="eyebrow">Strategy, Not Just Pixels</p>
                <h1>We design around <span className="accent">how your customers decide.</span></h1>
                <p className="lead">Every build starts with your goals — then we shape the layout, words, and flow to turn quiet visitors into booked calls.</p>
                <div className="hero-cta">
                  <a href="#contact" className="btn btn-primary">Book a Strategy Call</a>
                </div>
              </div></div>
            </div>
          </div>

          <div className="scroll-hint" id="scrollHint">Scroll</div>
        </div>
      </section>

      {/* Featured Work / Stats */}
      <section className="stats-band" id="work">
        <div className="container">
          <div className="stats-head">
            <h2>Featured Work</h2>
            <p className="sub">Crafted for industry leaders</p>
          </div>
          <div className="stats-grid">
            <div className="stat"><div className="num">50+</div><div className="label">Sites Built</div></div>
            <div className="stat"><div className="num">30+</div><div className="label">Companies</div></div>
            <div className="stat"><div className="num">+42%</div><div className="label">Inquiry Lift</div></div>
          </div>

          <div className="work-cards">
            <div className="work-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="wc-img" src="https://images.unsplash.com/photo-1504307651254-35680f356dfd?q=80&w=800&auto=format&fit=crop" alt="Home services websites" />
              <div className="wc-overlay"></div>
              <div className="wc-content">
                <div className="wc-header">
                  <div>
                    <h3>Home Services</h3>
                    <p>HVAC, roofing &amp; contractors</p>
                  </div>
                  <span className="wc-badge">Trades</span>
                </div>
                <div className="wc-tag">Built to book jobs</div>
              </div>
            </div>

            <div className="work-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="wc-img" src="https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=800&auto=format&fit=crop" alt="Corporate business websites" />
              <div className="wc-overlay"></div>
              <div className="wc-content">
                <div className="wc-header">
                  <div>
                    <h3>Corporate Businesses</h3>
                    <p>Professional &amp; B2B sites</p>
                  </div>
                  <span className="wc-badge">Corporate</span>
                </div>
                <div className="wc-tag">Built to win clients</div>
              </div>
            </div>

            <div className="work-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="wc-img" src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=800&auto=format&fit=crop" alt="Studios and gyms websites" />
              <div className="wc-overlay"></div>
              <div className="wc-content">
                <div className="wc-header">
                  <div>
                    <h3>Studios &amp; Gyms</h3>
                    <p>Memberships that convert</p>
                  </div>
                  <span className="wc-badge">Fitness</span>
                </div>
                <div className="wc-tag">Designed to grow</div>
              </div>
            </div>
          </div>

          <div className="founder-quote">
            <blockquote>&quot;Building websites that build Businesses&quot;</blockquote>
            <cite>— Samuel Prescod</cite>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="block" id="services">
        <div className="container">
          <div className="section-head">
            <p className="eyebrow">What We Do</p>
            <h2>Strategic Services</h2>
          </div>
          <div className="cards-3">
            <div className="feature-card">
              <span className="tag">Premium Standards</span>
              <h3>Web Design &amp; Dev</h3>
              <p>Custom websites built to attract, engage, and convert visitors into long-term customers.</p>
            </div>
            <div className="feature-card">
              <span className="tag">24/7 Support</span>
              <h3>Website Maintenance</h3>
              <p>Keep your digital asset secure, optimized, and performing at peak speeds 24/7.</p>
            </div>
            <div className="feature-card">
              <span className="tag">Impactful Visuals</span>
              <h3>Identity &amp; Branding</h3>
              <p>Professional logo design and visual branding that builds instant trust in your market.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials: scroll-driven stacked cards */}
      <section className="testimonials" id="testimonials">
        <div className="container">
          <div className="section-head" style={{ textAlign: "center", marginBottom: 0 }}>
            <p className="eyebrow">Testimonials</p>
            <h2>What clients say</h2>
          </div>
        </div>
        <div className="stack-scroll" id="stackScroll">
          <div className="stack-stage">
            <div className="stack-cards" id="stackCards">
              <article className="t-card">
                <div className="t-stars" aria-label="5 out of 5 stars">★★★★★</div>
                <blockquote>Samuel took the time to understand exactly what we wanted. The final website exceeded our expectations and immediately improved how clients viewed our business.</blockquote>
                <div className="t-person">
                  <span className="t-avatar">ED</span>
                  <div>
                    <span className="t-name">Emily Dywer</span>
                    <span className="t-role">Verified Client</span>
                  </div>
                </div>
              </article>

              <article className="t-card">
                <div className="t-stars" aria-label="5 out of 5 stars">★★★★★</div>
                <blockquote>Clear Design delivered quickly, communicated throughout the process, and created a website that helped us generate more leads.</blockquote>
                <div className="t-person">
                  <span className="t-avatar">BS</span>
                  <div>
                    <span className="t-name">Brad Scott</span>
                    <span className="t-role">Verified Client</span>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="block" id="pricing">
        <div className="container">
          <div className="pricing-head">
            <p className="eyebrow">Plans built for growth</p>
            <h2>Investment</h2>
            <p className="intro">Transparent pricing from $500 to $1,500+. Pick the level your business is ready for.</p>
          </div>
          <div className="price-grid">
            <div className="price-card">
              <div className="plan">Starter</div>
              <div className="amount">$500</div>
              <a href="#contact" className="btn btn-outline">Get Started</a>
            </div>
            <div className="price-card popular">
              <span className="popular-badge">Most Popular</span>
              <div className="plan">Growth</div>
              <div className="amount">$1,000</div>
              <a href="#contact" className="btn btn-primary">Get Started</a>
            </div>
            <div className="price-card">
              <div className="plan">Premium</div>
              <div className="amount">$1,500<span>+</span></div>
              <a href="#contact" className="btn btn-outline">Get Started</a>
            </div>
          </div>
          <div className="compare-link"><a href="#contact">Compare Plans →</a></div>
        </div>
      </section>

      {/* Final CTA + contact form */}
      <section className="final-cta" id="contact">
        <div className="container inner">
          <p className="eyebrow">Ready to grow?</p>
          <h2>Let&apos;s build a website that actually generates leads.</h2>
          <p>Tell us about your project and we&apos;ll be in touch to book your strategy call.</p>

          <form className="contact-form" id="contactForm" noValidate>
            <div className="cf-row">
              <input type="text" name="name" placeholder="Your name" autoComplete="name" required />
              <input type="email" name="email" placeholder="Email address" autoComplete="email" required />
            </div>
            <input type="tel" name="phone" placeholder="Phone (optional)" autoComplete="tel" />
            <textarea name="message" rows={4} placeholder="What kind of website do you need?" required></textarea>

            <input type="hidden" name="_subject" value="New strategy call request — Clear Design" />
            <input type="hidden" name="_template" value="table" />
            <input type="hidden" name="_captcha" value="false" />
            <input type="text" name="_honey" className="cf-honey" tabIndex={-1} autoComplete="off" />

            <button type="submit" className="btn btn-primary cf-submit" id="cfSubmit">Book a Strategy Call</button>
            <p className="cf-status" id="cfStatus" role="status" aria-live="polite"></p>
          </form>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <div className="wordmark-f"><b>CLEAR</b> DESIGN</div>
              <p>Toronto web design agency building high-converting websites for service businesses across North America.</p>
            </div>
            <div>
              <h4>Explore</h4>
              <ul>
                <li><a href="#services">Services</a></li>
                <li><a href="#work">Work</a></li>
                <li><a href="#pricing">Pricing</a></li>
                <li><a href="#contact">Contact</a></li>
              </ul>
            </div>
            <div className="contact">
              <h4>Contact</h4>
              <ul>
                <li><a href="tel:6479387327">647-938-7327</a></li>
                <li><a href="mailto:samueljackmanprescod@gmail.com">samueljackmanprescod@gmail.com</a></li>
                <li>Toronto, ON · Serving N. America</li>
              </ul>
            </div>
          </div>
          <div className="footer-bottom">© 2026 Clear Design Toronto — All Rights Reserved</div>
        </div>
      </footer>
    </>
  );
}
