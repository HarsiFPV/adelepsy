import assert from "node:assert/strict";
import { test } from "node:test";
import { canonicalUrl, siteOrigin } from "../src/lib/seo.ts";

// Exercises the same SSR entry that Vercel receives from the production build.
import server from "../.vercel/output/functions/__server.func/index.mjs";

const request = (path, origin = siteOrigin) => server.fetch(new Request(origin + path));

test("canonical paths and content search keys are independent of the host", () => {
  const url = new URL(
    canonicalUrl(
      "/fr/articles/caf%C3%A9%2Fphoto/",
      { utm_source: "newsletter", gclid: "abc", page: 2, view: "full" },
      ["page", "view"],
    ),
  );
  assert.equal(url.origin, siteOrigin);
  assert.equal(url.pathname, "/fr/articles/caf%C3%A9%2Fphoto");
  assert.equal(url.search, "?page=2&view=full");
  assert.equal(new URL(canonicalUrl("//example.invalid/article")).origin, siteOrigin);
});

test("the production SSR head, sitemap and robots agree on the official URLs", async () => {
  process.env.VERCEL_ENV = "production";
  const paths = ["/", "/rendez-vous"];
  for (const path of paths) {
    const alias = "https://preview.example.invalid";
    const response = await request(path + "?utm_source=test&fbclid=abc", alias);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("x-robots-tag"), null);
    const head = (await response.text()).split("</head>")[0];
    const canonicalTags = head.match(/<link\b[^>]*\brel="canonical"[^>]*>/g) ?? [];
    const ogUrls = head.match(/<meta\b[^>]*\bproperty="og:url"[^>]*>/g) ?? [];
    assert.equal(canonicalTags.length, 1);
    assert.equal(ogUrls.length, 1);
    assert.ok(canonicalTags[0].includes(`href="${siteOrigin}${path}"`));
    assert.ok(ogUrls[0].includes(`content="${siteOrigin}${path}"`));
  }

  const sitemap = await request("/sitemap.xml");
  assert.equal(sitemap.status, 200);
  assert.match(sitemap.headers.get("content-type") ?? "", /^application\/xml\b/);
  const xml = await sitemap.text();
  assert.deepEqual(
    [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url),
    paths.map((path) => siteOrigin + path),
  );
  assert.doesNotMatch(xml, /<lastmod>/);

  const robots = await request("/robots.txt");
  assert.equal(robots.status, 200);
  assert.match(robots.headers.get("content-type") ?? "", /^text\/plain\b/);
  assert.equal(
    await robots.text(),
    `User-agent: *\nAllow: /\n\nSitemap: ${siteOrigin}/sitemap.xml\n`,
  );

  const notFound = await request("/rendez-vous/introuvable");
  assert.equal(notFound.status, 404);
  assert.doesNotMatch(await notFound.text(), /rel="canonical"|property="og:url"/);
});

test("preview, development and unknown environments emit noindex without redirecting", async () => {
  for (const env of ["preview", "development", undefined]) {
    if (env) process.env.VERCEL_ENV = env;
    else delete process.env.VERCEL_ENV;
    for (const path of ["/", "/rendez-vous", "/robots.txt", "/sitemap.xml"]) {
      const response = await request(path, "https://preview.example.invalid");
      assert.equal(response.status, 200);
      assert.equal(response.headers.get("x-robots-tag"), "noindex");
      await response.body?.cancel();
    }
  }
});
