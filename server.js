// Tiny web server with no dependencies.
// Content lives in site.json. Styling lives in public/style.css.

const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, "public");

const TYPES = {
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".woff2": "font/woff2",
};

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const paras = (t) => String(t ?? "").split(/\n{2,}/).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join("\n");
const empty = (d, fallback) => `<p class="empty">${esc((d && d.empty) || fallback)}</p>`;
const fmtDate = (d) => {
  const t = new Date(d);
  return isNaN(t) ? esc(d || "") : t.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
};
const loadSite = () => JSON.parse(fs.readFileSync(path.join(__dirname, "site.json"), "utf8"));
const img = (src, alt) => (src ? `<img src="${esc(src)}" alt="${esc(alt || "")}" loading="lazy">` : "");

// ---------- Page bodies ----------

function homeBody(site) {
  const about = site.about
    ? `<section id="about"><h2>${esc(site.about.heading)}</h2>${(site.about.paragraphs || []).map((p) => `<p>${esc(p)}</p>`).join("\n")}</section>`
    : "";
  const items = site.items
    ? `<section id="work"><h2>${esc(site.items.heading)}</h2><ul class="items">${(site.items.list || [])
        .map((i) => `<li><h3>${esc(i.title)}</h3><p>${esc(i.text)}</p></li>`).join("\n")}</ul></section>`
    : "";
  const team = site.team
    ? `<section id="team"><h2>${esc(site.team.heading)}</h2><ul class="items team">${(site.team.list || [])
        .map((m) => `<li><h3>${esc(m.name)}</h3><p class="role">${esc(m.role)}</p>${m.text ? `<p>${esc(m.text)}</p>` : ""}</li>`).join("\n")}</ul></section>`
    : "";

  const c = site.contact;
  const emblem = site.emblem
    ? `<img class="emblem" src="${esc(site.emblem.image)}" alt="${esc(site.emblem.alt || "")}" width="260" height="260" loading="lazy">`
    : "";
  const form = c && c.formAction
    ? `<form class="contact-form" action="${esc(c.formAction)}" method="POST">
        ${Object.entries(c.formFields || {}).map(([k, v]) => `<input type="hidden" name="${esc(k)}" value="${esc(v)}">`).join("")}
        <label>Name<input name="name" required autocomplete="name"></label>
        <label>Email<input type="email" name="email" required autocomplete="email"></label>
        <label>Message<textarea name="message" rows="5" required></textarea></label>
        <input class="hp" type="text" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true">
        <button class="button" type="submit">SEND MESSAGE</button>
      </form>`
    : "";
  const contact = c
    ? `<section id="contact">${emblem}<h2>${esc(c.heading)}</h2>
        ${c.email ? `<p><a class="big-link" href="mailto:${esc(c.email)}">${esc(c.email)}</a></p>` : ""}
        ${form}
        <ul class="links">${(c.links || []).map((l) => `<li><a href="${esc(l.url)}" rel="noopener">${esc(l.label)}</a></li>`).join("\n")}</ul>
      </section>`
    : "";
  return about + items + team + contact;
}

const gamesBody = (d) =>
  (d.list || []).length
    ? `<ul class="items games">${d.list.map((g) =>
        `<li>${img(g.image, g.alt || g.title)}${g.status ? `<span class="tag">${esc(g.status)}</span>` : ""}<h3>${esc(g.title)}</h3><p>${esc(g.text)}</p>${
          g.url ? `<a class="more" href="${esc(g.url)}" rel="noopener">${esc(g.label || "Play on Roblox")} &rarr;</a>` : ""}</li>`).join("\n")}</ul>`
    : empty(d, "Our games will appear here. Check back soon.");

const updatesBody = (d) => {
  const posts = [...(d.list || [])].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return posts.length
    ? posts.map((p) =>
        `<article class="post"><time datetime="${esc(p.date)}">${fmtDate(p.date)}</time><h2>${esc(p.title)}</h2>${img(p.image, p.alt || p.title)}${paras(p.text)}${
          p.url ? `<a class="more" href="${esc(p.url)}" rel="noopener">${esc(p.label || "Read more")} &rarr;</a>` : ""}</article>`).join("\n")
    : empty(d, "No updates yet. Check back soon.");
};

const peeksBody = (d) =>
  (d.list || []).length
    ? `<ul class="peeks">${d.list.map((i) =>
        `<li><a href="${esc(i.image)}" target="_blank" rel="noopener">${img(i.image, i.alt || i.caption)}</a>${
          i.caption ? `<p class="cap">${esc(i.caption)}</p>` : ""}</li>`).join("\n")}</ul>`
    : empty(d, "Sneak peeks are coming soon.");

const socialsBody = (d, site) => {
  const links = [...(d.list || [])];
  if (d.includeEmail !== false && site.contact && site.contact.email)
    links.push({ label: "Email", text: site.contact.email, url: `mailto:${site.contact.email}` });
  return links.length
    ? `<ul class="socials">${links.map((l) =>
        `<li><a href="${esc(l.url)}" rel="noopener"><span class="s-label">${esc(l.label)}</span><span class="s-text">${esc(l.text || "")}</span></a></li>`).join("\n")}</ul>`
    : empty(d, "Links coming soon.");
};

const privacyBody = (d) => {
  const sections = (d.sections || []).map((s) => {
    const paragraphs = (s.paragraphs || []).map((p) => `<p>${esc(p)}</p>`).join("\n");
    const bullets = (s.bullets || []).length
      ? `<ul>${s.bullets.map((item) => `<li>${esc(item)}</li>`).join("\n")}</ul>`
      : "";
    const links = (s.links || []).length
      ? `<ul class="privacy-policy-links">${s.links.map((item) => `<li><a href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">${esc(item.label)}</a></li>`).join("\n")}</ul>`
      : "";
    return `<section class="privacy-policy-section"><h2>${esc(s.heading || "")}</h2>${paragraphs}${bullets}${links}</section>`;
  }).join("\n");
  return `<div class="privacy-policy">${sections}</div>`;
};
const PAGES = {
  "/games": { key: "games", title: "Games", body: gamesBody },
  "/updates": { key: "updates", title: "Updates", body: updatesBody },
  "/sneak-peeks": { key: "sneakPeeks", title: "Sneak Peeks", body: peeksBody },
  "/socials": { key: "socials", title: "Socials", body: socialsBody },
  "/privacy": { key: "privacy", title: "Privacy Policy", body: privacyBody },
};

// ---------- Layout ----------

function layout(site, { title, description, urlPath, body, hero = "", banner = "" }) {
  const t = site.theme || {};
  const font = t.font || "Bricolage Grotesque";
  const fontUrl = "https://fonts.googleapis.com/css2?family=" + encodeURIComponent(font).replace(/%20/g, "+") + ":wght@400;500;700;800&display=swap";
  const pageTitle = title ? `${title} | ${site.name}` : site.name;
  const desc = description || site.description || site.tagline;
  const canonical = site.url ? site.url.replace(/\/$/, "") + (urlPath === "/" ? "" : urlPath) : "";
  const nav = (site.nav || [{ label: "Home", url: "/" }])
    .map((l) => `<a href="${esc(l.url)}"${l.url === urlPath ? ' aria-current="page"' : ""}>${esc(l.label)}</a>`).join("\n");

  return `<!doctype html>
<html lang="${esc(site.language || "en")}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(pageTitle)}</title>
  <meta name="description" content="${esc(desc)}">
  <meta property="og:title" content="${esc(pageTitle)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta name="theme-color" content="${esc(t.background || "#090A0D")}">
  <meta property="og:type" content="website">
  ${canonical ? `<link rel="canonical" href="${esc(canonical)}"><meta property="og:url" content="${esc(canonical)}">` : ""}
  ${site.image ? `<meta property="og:image" content="${esc(site.image)}"><meta name="twitter:card" content="summary_large_image">` : '<meta name="twitter:card" content="summary">'}
  <link rel="icon" href="/favicon.png" type="image/png">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="${fontUrl}">
  <link rel="stylesheet" href="/style.css">
  <style>
    :root {
      --bg: ${esc(t.background || "#EEF1F6")};
      --text: ${esc(t.text || "#1B2433")};
      --muted: ${esc(t.muted || "#5B6578")};
      --accent: ${esc(t.accent || "#2F4BFF")};
      --font: "${esc(font)}", system-ui, sans-serif;
    }
  </style>
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header class="top">
    <a class="brand" href="/">${esc(site.name)}</a>
    <nav>${nav}</nav>
  </header>
  ${hero}
  <main id="main">
    ${body}
  </main>
  ${banner}
  <footer>${esc(site.footer || "")}<span class="footer-privacy"><a href="/privacy">Privacy Policy</a></span></footer>
  <script>
    if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const io = new IntersectionObserver((es) => es.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      }), { threshold: 0.12 });
      document.querySelectorAll("main section:not(.hero), .items li, .post, .peeks li, .socials li").forEach((el) => { el.classList.add("reveal"); io.observe(el); });
    }
  </script>
</body>
</html>`;
}

function heroHtml(site) {
  const h = site.hero || {};
  return `<section class="hero${h.image ? " has-image" : ""}"${h.image ? ` style="--hero-image:url('${esc(h.image)}')"` : ""}>
    <h1>${esc(site.name)}</h1>
    <p class="tagline">${esc(site.tagline)}</p>
    <div class="actions">${site.button ? `<a class="button" href="${esc(site.button.url)}">${esc(site.button.label)}</a>` : ""}${
      site.secondaryButton ? `<a class="button ghost" href="${esc(site.secondaryButton.url)}" rel="noopener">${esc(site.secondaryButton.label)}</a>` : ""}</div>
  </section>`;
}

function renderRoute(site, route) {
  if (route === "/" || route === "/index.html") {
    const banner = site.banner
      ? `<div class="banner"><img src="${esc(site.banner.image)}" alt="${esc(site.banner.alt || "")}" loading="lazy"></div>`
      : "";
    return layout(site, { urlPath: "/", hero: heroHtml(site), body: homeBody(site), banner });
  }
  const page = PAGES[route];
  if (!page) return null;
  const d = site[page.key] || {};
  const body = `<div class="page-head"><h1>${esc(d.heading || page.title)}</h1>${d.intro ? `<p class="lede">${esc(d.intro)}</p>` : ""}</div>
    <section class="page">${page.body(d, site)}</section>`;
  return layout(site, { title: page.title, description: d.intro, urlPath: route, body });
}

function sitemap(site) {
  const base = (site.url || "").replace(/\/$/, "");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${["/", ...Object.keys(PAGES)]
    .map((r) => `  <url><loc>${esc(base + (r === "/" ? "/" : r))}</loc></url>`).join("\n")}\n</urlset>\n`;
}

// ---------- Admin editor ----------
// Needs env var ADMIN_PASSWORD. With GITHUB_TOKEN + GITHUB_REPO (+ GITHUB_BRANCH) set, saves are
// committed to GitHub and Railway redeploys. Without them it writes files on this machine (local use).

const crypto = require("crypto");
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
const GH = { token: process.env.GITHUB_TOKEN, repo: process.env.GITHUB_REPO, branch: process.env.GITHUB_BRANCH || "main" };
const ghMode = () => Boolean(GH.token && GH.repo);
const COOKIE = "ihs_admin";
const sha = (v) => crypto.createHash("sha256").update(v).digest();
const sign = (v) => crypto.createHmac("sha256", sha("ihs-session:" + ADMIN_PASSWORD)).update(v).digest("hex");
const safeEq = (a, b) => crypto.timingSafeEqual(sha(String(a)), sha(String(b)));
const cookies = (req) =>
  Object.fromEntries((req.headers.cookie || "").split(";").map((c) => c.trim().split(/=(.*)/s).slice(0, 2)).filter((p) => p[0]));
function loggedIn(req) {
  const [exp, sig] = (cookies(req)[COOKIE] || "").split(".");
  return Boolean(exp && sig && Number(exp) > Date.now() && safeEq(sig, sign(exp)));
}
const json = (res, status, obj) => {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(obj));
};
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > limit) { reject(new Error("Request too large")); req.destroy(); } else chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}
const attempts = new Map();

const clip = (v, n) => (typeof v === "string" ? v.slice(0, n) : "");
const safeUrl = (u) => {
  u = clip(u, 500).trim();
  return u === "" || /^(https?:\/\/|mailto:|\/(?!\/))/i.test(u) ? u : null;
};

// Keep the editor flexible enough to manage the complete site.json while validating
// values before they are committed to GitHub.
function sanitizeSiteValue(value, key = "", depth = 0) {
  if (depth > 12) throw new Error("The site settings are nested too deeply.");
  if (value === null || typeof value === "boolean") return value;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("A setting contains an invalid number.");
    return value;
  }
  if (typeof value === "string") {
    const text = value.slice(0, 12000);
    if (/(url|image|src|href|action)$/i.test(key)) {
      const checked = safeUrl(text);
      if (checked === null) throw new Error(`Invalid link or image path in "${key}". Use https://, mailto: or a site path beginning with /.`);
      return checked;
    }
    return text;
  }
  if (Array.isArray(value)) return value.slice(0, 200).map((item) => sanitizeSiteValue(item, "", depth + 1));
  if (value && typeof value === "object") {
    const clean = {};
    for (const [childKey, childValue] of Object.entries(value).slice(0, 200)) {
      if (["__proto__", "prototype", "constructor"].includes(childKey)) continue;
      clean[childKey] = sanitizeSiteValue(childValue, childKey, depth + 1);
    }
    return clean;
  }
  throw new Error("The site settings contain an unsupported value.");
}

function cleanSite(input, current) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("The site settings must be a JSON object.");
  }
  const cleaned = sanitizeSiteValue(input);
  if (!cleaned.name || typeof cleaned.name !== "string") cleaned.name = current.name || "Iron Heart Studios";
  return cleaned;
}
const imgOk = (b) =>
  (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) || (b[0] === 0xff && b[1] === 0xd8) ||
  b.slice(0, 4).toString() === "GIF8" || (b.slice(0, 4).toString() === "RIFF" && b.slice(8, 12).toString() === "WEBP");

async function gh(method, p, body, accept) {
  return fetch(`https://api.github.com/repos/${GH.repo}${p}`, {
    method,
    headers: { Authorization: `Bearer ${GH.token}`, Accept: accept || "application/vnd.github+json", "User-Agent": "ihs-site-editor", "X-GitHub-Api-Version": "2022-11-28", ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
}
async function currentSite() {
  if (!ghMode()) return loadSite();
  const r = await gh("GET", `/contents/site.json?ref=${encodeURIComponent(GH.branch)}`, null, "application/vnd.github.raw+json");
  if (!r.ok) throw new Error(`Couldn't read site.json from GitHub (${r.status}). Check GITHUB_TOKEN, GITHUB_REPO and GITHUB_BRANCH.`);
  return JSON.parse(await r.text());
}
async function persist(repoPath, buf, message) {
  if (!ghMode()) {
    const full = path.join(__dirname, repoPath);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    return fs.writeFileSync(full, buf);
  }
  let sha1;
  const g = await gh("GET", `/contents/${repoPath}?ref=${encodeURIComponent(GH.branch)}`);
  if (g.ok) sha1 = (await g.json()).sha;
  else if (g.status !== 404) throw new Error(`GitHub read failed (${g.status}).`);
  const r = await gh("PUT", `/contents/${repoPath}`, { message, content: buf.toString("base64"), branch: GH.branch, ...(sha1 ? { sha: sha1 } : {}) });
  if (!r.ok) throw new Error(`GitHub save failed (${r.status}). The token needs Contents: read and write access to the repo.`);
}

async function handleApi(req, res, route) {
  if (!ADMIN_PASSWORD) return json(res, 503, { error: "The editor is switched off. Set the ADMIN_PASSWORD environment variable." });
  const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
  const post = req.method === "POST";
  if (post) {
    const o = req.headers.origin;
    let ok = !o;
    if (o) try { ok = new URL(o).host === req.headers.host; } catch {}
    if (!ok || req.headers["x-requested-with"] !== "fetch") return json(res, 403, { error: "Request blocked." });
  }
  if (post && route === "/admin/api/login") {
    const a = attempts.get(ip);
    if (a && Date.now() - a.t < 600000 && a.n >= 10) return json(res, 429, { error: "Too many attempts. Try again in 10 minutes." });
    const body = JSON.parse((await readBody(req, 10000)) || "{}");
    if (!safeEq(body.password || "", ADMIN_PASSWORD)) {
      const n = a && Date.now() - a.t < 600000 ? a.n + 1 : 1;
      attempts.set(ip, { n, t: a && n > 1 ? a.t : Date.now() });
      return json(res, 401, { error: "Wrong password" });
    }
    attempts.delete(ip);
    const exp = String(Date.now() + 12 * 3600 * 1000);
    res.setHeader("Set-Cookie", `${COOKIE}=${exp}.${sign(exp)}; HttpOnly; SameSite=Strict; Path=/admin; Max-Age=43200${req.headers["x-forwarded-proto"] === "https" ? "; Secure" : ""}`);
    return json(res, 200, { ok: true });
  }
  if (post && route === "/admin/api/logout") {
    res.setHeader("Set-Cookie", `${COOKIE}=; HttpOnly; SameSite=Strict; Path=/admin; Max-Age=0`);
    return json(res, 200, { ok: true });
  }
  if (!loggedIn(req)) return json(res, 401, { error: "Not logged in" });
  if (!post && route === "/admin/api/site") {
    const cur = await currentSite();
    return json(res, 200, { mode: ghMode() ? "github" : "local", site: cur });
  }
  if (post && route === "/admin/api/save") {
    const body = JSON.parse(await readBody(req, 30000000));
    const next = cleanSite(body.site || {}, await currentSite());
    const files = (Array.isArray(body.files) ? body.files : []).slice(0, 20).map((f) => {
      const m = /^\/uploads\/([a-z0-9][a-z0-9._-]{0,80}\.(webp|jpe?g|png|gif))$/.exec(String(f.path));
      const buf = Buffer.from(String(f.base64 || ""), "base64");
      if (!m || !buf.length || buf.length > 6e6 || !imgOk(buf)) throw new Error("One of the images couldn't be accepted.");
      return { repoPath: `public/uploads/${m[1]}`, buf };
    });
    for (const f of files) await persist(f.repoPath, f.buf, `Add image ${path.basename(f.repoPath)} via editor`);
    await persist("site.json", Buffer.from(JSON.stringify(next, null, 2) + "\n"), "Update site content via editor");
    return json(res, 200, { ok: true, message: ghMode() ? "Saved to GitHub. Your changes will be live in about a minute." : "Saved to site.json." });
  }
  return json(res, 404, { error: "Not found" });
}

// ---------- Server ----------

const server = http.createServer((req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  let urlPath;
  try {
    urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
  } catch {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    return res.end("Bad request");
  }
  const route = urlPath.length > 1 ? urlPath.replace(/\/+$/, "") || "/" : urlPath;

  // Admin editor
  if (route === "/admin") {
    res.writeHead(ADMIN_PASSWORD ? 200 : 503, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" });
    return res.end(ADMIN_PASSWORD ? fs.readFileSync(path.join(__dirname, "admin.html")) : "The editor is switched off. Set the ADMIN_PASSWORD environment variable.");
  }
  if (route.startsWith("/admin/api/")) {
    handleApi(req, res, route).catch((err) => {
      if (!res.headersSent) json(res, 400, { error: err.message });
    });
    return;
  }

  // Pages, built fresh from site.json
  if (route === "/" || route === "/index.html" || PAGES[route] || route === "/sitemap.xml") {
    try {
      const site = loadSite();
      if (route === "/sitemap.xml") {
        res.writeHead(200, { "Content-Type": TYPES[".xml"] });
        return res.end(sitemap(site));
      }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(renderRoute(site, route));
    } catch (err) {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("There is a problem with site.json:\n\n" + err.message);
    }
  }

  // Static files from /public
  const filePath = path.join(PUBLIC, path.normalize(urlPath));
  if (!filePath.startsWith(PUBLIC)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      let html;
      try {
        html = layout(loadSite(), {
          title: "Page not found",
          urlPath: "/404",
          body: `<section class="page"><h2>Page not found</h2><p>That page doesn't exist.</p><a class="button" href="/">Back to the homepage</a></section>`,
        });
      } catch {
        html = "<!doctype html><title>Not found</title><h1>Page not found</h1>";
      }
      res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(html);
    }
    res.writeHead(200, {
      "Content-Type": TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "public, max-age=3600",
    });
    res.end(data);
  });
});

server.listen(PORT, "0.0.0.0", () => console.log(`Site running on port ${PORT}`));
