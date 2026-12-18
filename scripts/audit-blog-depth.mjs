/*
 * Run from the repository root with Node 22.13+:
 * node scripts/audit-blog-depth.mjs [--baseline=<git-ref>] [--require-all] [--base-url=<preview>]
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { gzipSync } from "node:zlib";

const MIN_WORDS = 1800;
const baseline = process.argv.find((arg) => arg.startsWith("--baseline="))?.slice(11);
const requireAll = process.argv.includes("--require-all");
const preview = process.argv.find((arg) => arg.startsWith("--base-url="))?.slice(11);
const imports = /^import .*?;\r?\n/gm;
const dataImports = /^import \{ ([^}]+) \} from "@\/data\/([\w-]+)";/gm;
const toUri = (source) =>
  `data:text/javascript;base64,${Buffer.from(stripTypeScriptTypes(source)).toString("base64")}`;

const read = (path, ref) =>
  ref
    ? execFileSync("git", ["show", `${ref}:${path}`], { encoding: "utf8", maxBuffer: 8 * 1024 * 1024 })
    : readFileSync(path, "utf8");

async function getCanonicalPosts(ref) {
  const fullSource = read("src/lib/blog-data.ts", ref);
  const localModules = [...fullSource.matchAll(dataImports)].map(([, bindings, name]) =>
    `import { ${bindings} } from "${toUri(read(`src/data/${name}.ts`, ref).replace(imports, ""))}";`,
  );
  // Evaluate the checked-in catalog and pure merge logic, not the browser hooks.
  const source = fullSource.replace(imports, "").split("export function getStoredBlogPosts")[0];
  const blog = await import(toUri(localModules.join("\n") + "\n" + source));
  const { blogPosts: configPosts } = JSON.parse(read("public/site-config.json", ref));
  const posts = blog.mergeBlogPosts(blog.BLOG_POSTS, configPosts ?? []);
  return { posts, toBlogTeaser: blog.toBlogTeaser, countWords: blog.countBlogBodyWords, merge: blog.mergeBlogPosts };
}

function legacyWordCount(sections) {
  return sections.flatMap((section) => [
    ...section.paragraphs,
    ...section.bulletPoints ?? [],
    ...section.subsections?.flatMap((subsection) => subsection.paragraphs) ?? [],
  ]).join(" ").match(/[\p{Script=Arabic}]+(?:\u200C[\p{Script=Arabic}]+)*/gu)?.length ?? 0;
}

const [active, prior] = await Promise.all([
  getCanonicalPosts(),
  baseline ? getCanonicalPosts(baseline) : undefined,
]);
const previous = new Map(prior?.posts.map((post) => [post.slug, post]));
if (prior) assert.equal(active.posts.length, prior.posts.length, "canonical count changed");
const articleSlugs = new Set(active.posts.map((post) => post.slug));
const productSlugs = new Set(JSON.parse(read("public/site-config.json")).products.map((product) => product.slug));
assert.equal(articleSlugs.size, active.posts.length);
let qualified = 0;
let qualityErrors = 0;
console.log("slug\tbefore_words\tcurrent_words\tstatus");
for (const post of active.posts) {
  const before = previous.get(post.slug);
  if (prior) {
    assert.ok(before, `missing original slug: ${post.slug}`);
    for (const key of ["aliases", "author", "category", "coverImage", "publishIsoDate", "targetProductSlug", "targetProductType"]) {
      assert.deepEqual(post[key], before[key], `${post.slug}: changed ${key}`);
    }
  }
  const count = (active.countWords ?? legacyWordCount)(post.sections);
  const oldCount = before ? (prior.countWords ?? legacyWordCount)(before.sections) : null;
  let status = "pending";
  if (count >= MIN_WORDS) {
    const missing = [];
    if (!post.sources?.length || !post.sources.every(({ label, url }) => label && url.startsWith("https://"))) {
      missing.push("sources");
    }
    const prose = post.sections.flatMap((section) => [
      ...section.paragraphs,
      ...section.bulletPoints ?? [],
      ...section.subsections?.flatMap((subsection) => subsection.paragraphs) ?? [],
    ]).join("\n");
    for (const [, kind, slug] of prose.matchAll(/\]\(\/(blog|products)\/([a-z0-9][a-z0-9-]*)\)/g)) {
      if (!(kind === "blog" ? articleSlugs : productSlugs).has(slug)) missing.push(`unknown /${kind}/${slug}`);
    }
    if ((post.faqs?.length ?? 0) < 4) missing.push("visible FAQs");
    if (!post.sections.some((section) => section.table)) missing.push("comparison table");
    if (!post.conclusion?.text) missing.push("conclusion");
    status = missing.length ? `CHECK: ${missing.join(", ")}` : "verified";
    if (missing.length) qualityErrors++;
    else qualified++;
  }
  console.log([post.slug, oldCount ?? "—", count, status].join("\t"));
}
console.log(`Verified ${qualified}/${active.posts.length} canonical articles.`);

const editedTestCase = active.posts.find((post) => post.slug === "financial-goal-planning-google-sheets-2026");
if (editedTestCase && active.countWords && active.countWords(editedTestCase.sections) >= MIN_WORDS) {
  const adminEdit = {
    ...editedTestCase,
    title: "Test-only newer editorial title",
    readTime: "5",
    lastUpdatedIsoDate: "2026-12-19T12:00:00+03:30",
    sections: editedTestCase.sections.map((section) => ({ ...section })),
  };
  const [newerDeep] = active.merge([editedTestCase], [adminEdit]);
  assert.equal(newerDeep.title, adminEdit.title);
  assert.equal(newerDeep.slug, editedTestCase.slug);
  assert.equal(newerDeep.lastUpdatedIsoDate, adminEdit.lastUpdatedIsoDate);
  assert.equal(newerDeep.readTime, editedTestCase.readTime);
  const [newerThin] = active.merge([editedTestCase], [{ ...adminEdit, sections: [] }]);
  assert.equal(newerThin.title, editedTestCase.title);
  assert.equal(newerThin.lastUpdatedIsoDate, editedTestCase.lastUpdatedIsoDate);
  const [olderDeep] = active.merge([editedTestCase], [{ ...adminEdit, lastUpdatedIsoDate: "2026-12-17T23:59:59Z" }]);
  assert.equal(olderDeep.title, editedTestCase.title);
  console.log("Newer substantial admin edits preserved; older or incomplete inputs retain the editorial release.");
}


if (active.toBlogTeaser) {
  const cards = active.posts.map(active.toBlogTeaser);
  cards.forEach((card, index) => {
    assert.equal(card.slug, active.posts[index].slug);
    assert.equal(card.title, active.posts[index].title);
    assert.equal(card.sections.length, 0);
    assert.equal(card.faqs, undefined);
    assert.equal(card.sources, undefined);
  });
  const jsonBytes = Buffer.from(JSON.stringify(cards));
  console.log(`Card payload: ${jsonBytes.length} bytes JSON / ${gzipSync(jsonBytes).length} bytes gzip.`);
}

if (preview) {
  const origin = new URL(preview);
  assert.ok(origin.protocol === "http:" || origin.protocol === "https:");
  let linked = 0;
  for (const { slug } of active.posts) {
    const url = new URL(`/blog/${encodeURIComponent(slug)}`, origin);
    const response = await fetch(url, { signal: AbortSignal.timeout(20000), redirect: "manual" });
    if (response.status !== 200) {
      console.error(`${slug}: preview HTTP ${response.status}`);
      qualityErrors++;
      continue;
    }
    const html = await response.text();
    const article = /<article\b[^>]*>([\s\S]*?)<\/article>/i.exec(html)?.[1] ?? "";
    const anchors = [...article.matchAll(/<a\b[^>]*\bhref=["']([^"']+)["']/gi)]
      .map(([, href]) => new URL(href.replaceAll("&amp;", "&"), origin))
      .filter((link) => link.origin === origin.origin)
      .map((link) => link.pathname);
    const productLink = anchors.some((path) => path.startsWith("/products/") && productSlugs.has(path.slice(10)));
    const articleLink = anchors.some((path) => path.startsWith("/blog/") && path !== url.pathname && articleSlugs.has(path.slice(6)));
    if (productLink && articleLink) linked++;
    else {
      qualityErrors++;
      console.error(`${slug}: article HTML missing ${!productLink ? "product link " : ""}${!articleLink ? "related article link" : ""}`);
    }
  }
  console.log(`Rendered contextual links: ${linked}/${active.posts.length} articles.`);
}

if (qualityErrors || (requireAll && qualified !== active.posts.length)) process.exitCode = 1;
