# Synthetic examples (no live requests)

## A. Public article with conflicting index signals

Requested scope: fixture-only; `/guides/costs` intended public. Public root `https://demo.example`; sample date 2026-01-01.

`robots.txt`:

```
User-agent: *
Disallow: /guides/
```

Fixture response `GET /guides/costs`: 200; header `X-Robots-Tag: noindex`; HTML includes `<link rel="canonical" href="https://demo.example/guides/costs">`, `<title>Cost guide</title>` and a readable main heading. Sitemap includes exactly `https://demo.example/guides/costs`. No provider index report or actual AI answer supplied.

Expected report:
- High `crawl-rule`: wildcard robots rule disallows intended-public article. Recommend owner confirm intended policy and narrow/remove the specific rule only if authorized. Verify applicable robots rule against exact public path after approval.
- High `index-directive`: response declares noindex. This is incompatible with stated target; blocked crawler cannot read it. Recommend authorized review/removal of the header and verification on the final 200 response, without weakening private protections.
- `canonical` pass for supplied fixture; `sitemap` medium inconsistency (non-index-intended directive on submitted URL); `actual-index` and `AI-citation` unverified. A 200 response and sitemap presence establish neither indexing nor citation.
- No live changes, real crawler requests or indexing submissions.

## B. Private dashboard with an otherwise readable public home

Requested scope: fixture-only. Public home `/`; private account route `/account`; owner wants no training-policy changes. Sitemap lists `/` only. `GET /` fixture: 200, self-canonical, heading, short accurate answer, primary-source link; JSON-LD `Organization` name `Example Tools` matches visible content. `GET /account` fixture: 302 to authorized login and no sensitive data in response. No rendered DOM or external validator provided. No provider observations.

Expected report:
- `private-protection`: pass for sampled response, not proof of comprehensive authorization coverage. Preserve protection and keep the account route absent from sitemap. Do not request indexing or relax policies.
- `structured-data`: JSON-LD parse and visible name consistency pass; provider rich-result eligibility unverified.
- `public-crawl-access`: fixture response accessible; actual crawler visitation unverified; index state and citations unknown.
- `content-answer`: pass for observed visible answer and source link, not a prediction of ranking.
- `rendered-content`: unverified; no performance measurements. Do not declare the whole site broken because the protected dashboard redirects.
