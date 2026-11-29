// Tiny web server with no dependencies. You shouldn't need to edit this file.
// Customise the site by editing site.json and public/style.css.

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
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
};

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function render(site) {
  const t = site.theme || {};
  const font = t.font || "Bricolage Grotesque";
  const fontUrl =
    "https://fonts.googleapis.com/css2?family=" +
    encodeURIComponent(font).replace(/%20/g, "+") +
    ":wght@400;500;700;800&display=swap";

  const about = site.about
    ? `<section id="about">
        <h2>${esc(site.about.heading)}</h2>
        ${(site.about.paragraphs || []).map((p) => `<p>${esc(p)}</p>`).join("\n")}
      </section>`
    : "";

  const items = site.items
    ? `<section id="work">
        <h2>${esc(site.items.heading)}</h2>
        <ul class="items">
          ${(site.items.list || [])
            .map((i) => `<li><h3>${esc(i.title)}</h3><p>${esc(i.text)}</p></li>`)
            .join("\n")}
        </ul>
      </section>`
    : "";

  const c = site.contact;
  const contact = c
    ? `<section id="contact">
        <h2>${esc(c.heading)}</h2>
        ${c.email ? `<p><a class="big-link" href="mailto:${esc(c.email)}">${esc(c.email)}</a></p>` : ""}
        <ul class="links">
          ${(c.links || [])
            .map((l) => `<li><a href="${esc(l.url)}" rel="noopener">${esc(l.label)}</a></li>`)
            .join("\n")}
        </ul>
      </section>`
    : "";

  const nav = [
    site.about && '<a href="#about">About</a>',
    site.items && `<a href="#work">${esc(site.items.heading)}</a>`,
    c && `<a href="#contact">${esc(c.heading)}</a>`,
  ]
    .filter(Boolean)
    .join("\n");

  return `<!doctype html>
<html lang="${esc(site.language || "en")}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(site.name)}</title>
  <meta name="description" content="${esc(site.description || site.tagline)}">
  <meta property="og:title" content="${esc(site.name)}">
  <meta property="og:description" content="${esc(site.description || site.tagline)}">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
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
  <header class="top">
    <a class="brand" href="/">${esc(site.name)}</a>
    <nav>${nav}</nav>
  </header>
  <main>
    <section class="hero">
      <h1>${esc(site.name)}</h1>
      <p class="tagline">${esc(site.tagline)}</p>
      ${site.button ? `<a class="button" href="${esc(site.button.url)}">${esc(site.button.label)}</a>` : ""}
    </section>
    ${about}
    ${items}
    ${contact}
  </main>
  <footer>${esc(site.footer || "")}</footer>
</body>
</html>`;
}

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);

  // Home page, built fresh from site.json
  if (urlPath === "/" || urlPath === "/index.html") {
    try {
      const site = JSON.parse(fs.readFileSync(path.join(__dirname, "site.json"), "utf8"));
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(render(site));
    } catch (err) {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("There is a problem with site.json:\n\n" + err.message);
    }
    return;
  }

  // Static files from /public
  const filePath = path.join(PUBLIC, path.normalize(urlPath));
  if (!filePath.startsWith(PUBLIC)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(
        '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">' +
          '<link rel="stylesheet" href="/style.css"><main class="hero"><h1>Page not found</h1>' +
          '<p class="tagline">That page doesn\'t exist.</p><a class="button" href="/">Back to the homepage</a></main>'
      );
    }
    res.writeHead(200, {
      "Content-Type": TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "public, max-age=3600",
    });
    res.end(data);
  });
});

server.listen(PORT, "0.0.0.0", () => console.log(`Site running on port ${PORT}`));
