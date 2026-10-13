# Diagrams

Mermaid diagrams. GitHub renders them directly.

| Diagram | What it shows |
| --- | --- |
| [Three-tier request flow](three-tier-request-flow.md) | How a page request reaches the shared router through a server-side tRPC call |
| [Result statuses](result-statuses.md) | How a finish time becomes `finished` or `OTL`, which status is ranked, and the display order of the rest |
| [Classification flow](classification-flow.md) | How `results.standings` ranks finishers, assigns age groups, medals and plaques, and orders non-finishers |
| [Public pages data flow](public-pages-data-flow.md) | How a page sends its shell, streams its data, and handles a missing course or an API failure |
| [Public pages SEO flow](public-pages-seo-flow.md) | How titles, addresses, structured data, the sitemap and `robots.txt` come from the settings and the API |
| [Test pyramid](test-pyramid.md) | The test layers in this repository, from type tests to browser tests, with their measured counts |
