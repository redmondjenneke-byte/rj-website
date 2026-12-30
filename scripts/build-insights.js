const fs = require("fs");
const path = require("path");
const matter = require("gray-matter");
const { marked } = require("marked");

const ROOT = process.cwd();
const CONTENT_DIR = path.join(ROOT, "content", "insights");
const SITE = "https://redmondjenneke.com.au";
const OUT_DIR = path.join(ROOT, "insights");

function esc(s = "") {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}
function isoDate(value, file, field) {
  const result = value instanceof Date
    ? value.toISOString().slice(0, 10)
    : String(value).trim();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(result)) {
    throw new Error(`${field} must be YYYY-MM-DD in ${file}`);
  }

  return result;
}
function dateText(value) {
  const d = new Date(`${value}T00:00:00`);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
function cleanSlug(s) {
  return String(s || "").trim().toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
}
function articleHtml(a, bodyHtml) {
  const url = `${SITE}/insights/${a.slug}/`;
  const title = `${a.title} | RJ`;
  const author = a.author || "Redmond Jenneke";
  const pub = a.date;
  const mod = a.modifiedDate || a.date;
  const description = a.description;
  const breadcrumb = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Home", "item": `${SITE}/` },
      { "@type": "ListItem", "position": 2, "name": a.title, "item": url }
    ]
  };
  const articleSchema = {
    "@context": "https://schema.org", "@type": "Article",
    "headline": a.title, "description": description,
    "author": { "@type": "Person", "name": author },
    "datePublished": pub, "dateModified": mod, "mainEntityOfPage": url
  };
  return `<!doctype html><html lang="en-AU"><head><script async src="https://www.googletagmanager.com/gtm.js?id=GTM-W58ZTZXH"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
</script><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}"><meta property="og:type" content="article"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${url}"><meta property="og:locale" content="en_AU"><meta property="og:site_name" content="Redmond Jenneke Investigation Services"><meta name="twitter:card" content="summary">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/css/style.css"><script type="application/ld+json">${JSON.stringify(breadcrumb)}</script><script type="application/ld+json">${JSON.stringify(articleSchema)}</script></head><body>
<a class="skip" href="#main">Skip to content</a>
<header class="hd"><a class="brand" href="/"><span class="mono">RJ</span><span><b>Redmond Jenneke</b><small>Investigation Services</small></span></a>
<button class="tg" aria-expanded="false" aria-controls="nv">Menu</button>
<nav id="nv" class="nv" aria-label="Main"><a href="/services/">Services</a><a href="/about/">About</a><a href="/pricing/">Pricing</a><a href="/faq/">FAQ</a><a href="/insights/">Insights</a><a href="/contact/">Contact</a><a class="ph" href="tel:+61280152987" data-track="phone_click">02 8015 2987</a>
<a class="btn sm" href="tel:+61280152987" data-track="phone_click">Call 02 8015 2987</a><a class="btn sm o" href="mailto:redmond.jenneke@icloud.com?subject=Confidential%20Investigation%20Enquiry" data-track="email_click">Email Enquiry</a></nav></header>
<main id="main"><nav class="bc" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/insights/">Insights</a> / <span>${esc(a.title)}</span></nav><article class="wrap"><h1>${esc(a.title)}</h1><p class="meta">By ${esc(author)} · Published ${esc(dateText(pub))} · Reviewed ${esc(dateText(mod))}</p>${bodyHtml}</article><section class="cta"><h2>Discuss your investigation</h2><p>Enquiries are confidential.
Please do not include evidence, passwords or identity documents in your first message.</p><a class="btn" href="/contact/#enquiry" data-track="quote_click">Request a Confidential Quote</a> <a class="btn o" href="tel:+61280152987" data-track="phone_click">Call 02 8015 2987</a> <a class="btn o" href="mailto:redmond.jenneke@icloud.com?subject=Confidential%20Investigation%20Enquiry" data-track="email_click">Email Enquiry</a></section></main>
<footer class="ft"><b>Redmond Jenneke</b><br>Investigation Services<br><small>Desktop Investigations | Cybersecurity Investigations | <a href="/bug-sweeping/">Bug Sweeping</a> | Intelligence Research | Due Diligence</small>
<p>Telephone: <a href="tel:+61280152987" data-track="phone_click">02 8015 2987</a><br>Email: <a href="mailto:redmond.jenneke@icloud.com?subject=Confidential%20Investigation%20Enquiry" data-track="email_click">redmond.jenneke@icloud.com</a><br>Serving Sydney and Greater Sydney, NSW<br>NSW Master Licence No. 00011883</p>
<p><a href="/privacy/">Privacy</a> · <a href="/terms/">Terms</a> · <a href="/faq/">FAQ</a> · <a href="/sitemap.xml">Sitemap</a></p></footer>
<div class="bar"><a href="tel:+61280152987" data-track="phone_click">Call</a><a href="mailto:redmond.jenneke@icloud.com?subject=Confidential%20Investigation%20Enquiry" data-track="email_click">Email</a><a href="/contact/#enquiry" data-track="quote_click">Get a Quote</a></div>
<script src="/js/main.js" defer></script></body></html>`;
}

if (!fs.existsSync(CONTENT_DIR)) {
  console.log("No content/insights directory yet; nothing to build.");
  process.exit(0);
}
const entries = fs.readdirSync(CONTENT_DIR).filter(f => f.endsWith(".md"));
const articles = [];
for (const file of entries) {
  const raw = fs.readFileSync(path.join(CONTENT_DIR, file), "utf8");
  const parsed = matter(raw);
  const d = parsed.data;
  const slug = cleanSlug(d.slug || path.basename(file, ".md"));
  if (!d.title || !d.description || !slug || !d.date) {
    throw new Error(`Missing required title, description, slug or date in ${file}`);
  }
  const date = isoDate(d.date, file, "Publication date");
  const modifiedDate = isoDate(d.modifiedDate || d.date, file, "Last reviewed date");
  const bodyHtml = marked.parse(parsed.content);

  articles.push({
    title: String(d.title),
    description: String(d.description),
    slug,
    date,
    modifiedDate,
    author: String(d.author || "Redmond Jenneke"),
    bodyHtml
  });
}
const seen = new Set();
for (const a of articles) {
  if (seen.has(a.slug)) throw new Error(`Duplicate article slug: ${a.slug}`);
  seen.add(a.slug);
  const dir = path.join(OUT_DIR, a.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), articleHtml(a, a.bodyHtml), "utf8");
  console.log(`Built /insights/${a.slug}/`);
}

// Preserve all existing links, then append generated articles newest-first without duplicates.
const indexPath = path.join(OUT_DIR, "index.html");
let indexHtml = fs.readFileSync(indexPath, "utf8");
const listMatch = indexHtml.match(/<ul class="rl">([\s\S]*?)<\/ul>/i);
if (!listMatch) throw new Error('Could not find the existing <ul class="rl"> in insights/index.html');
const existingItems = [...listMatch[1].matchAll(/<li>[\s\S]*?<\/li>/gi)].map(m => m[0]);
const existingHrefs = new Set([...listMatch[1].matchAll(/href=["']([^"']+)["']/gi)].map(m => m[1]));
const newItems = articles.sort((a,b) => b.date.localeCompare(a.date)).filter(a => !existingHrefs.has(`/insights/${a.slug}/`))
  .map(a => `<li><a href="/insights/${a.slug}/">${esc(a.title)}</a></li>`);
const combined = [...newItems, ...existingItems].join("");
indexHtml = indexHtml.replace(listMatch[0], `<ul class="rl">${combined}</ul>`);
fs.writeFileSync(indexPath, indexHtml, "utf8");

// Add newly generated URLs to sitemap while retaining all existing entries.
const sitemapPath = path.join(ROOT, "sitemap.xml");
if (fs.existsSync(sitemapPath)) {
  let xml = fs.readFileSync(sitemapPath, "utf8");
  for (const a of articles) {
    const loc = `${SITE}/insights/${a.slug}/`;
    if (!xml.includes(`<loc>${loc}</loc>`)) {
      xml = xml.replace("</urlset>", `<url><loc>${loc}</loc></url></urlset>`);
    }
  }
  fs.writeFileSync(sitemapPath, xml, "utf8");
}
console.log(`Insights build complete. ${articles.length} CMS article(s) processed.`);
