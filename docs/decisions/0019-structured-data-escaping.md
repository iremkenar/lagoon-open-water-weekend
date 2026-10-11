# 0019: Escaping in structured data

- Status: accepted
- Date: 2026-10-11

## Context
The pages embed schema.org data as JSON-LD in a `script` element. The data includes names and descriptions that come from the API and that organizers will edit later, so the text cannot be trusted not to contain `</script>`.

## Options considered
1. Serialize with `JSON.stringify`, then replace every `<` with `\u003c`, and the line and paragraph separators (U+2028 and U+2029) with `\u2028` and `\u2029`. Chosen: the parsed value is unchanged and the text can never close the element.
2. `JSON.stringify` alone. Rejected: a `</script>` in a value ends the element and lets the rest run as markup.
3. Pass the JSON as React children. Rejected: React escapes the text as HTML, which makes the JSON invalid for crawlers.
4. Sanitize or strip the text. Rejected: it changes the data instead of encoding it.

## Decision
`serializeJsonLd` returns `JSON.stringify(data)` with `<` written as `\u003c`, U+2028 as `\u2028` and U+2029 as `\u2029`. `JsonLd` writes the result with `dangerouslySetInnerHTML` into one `script` of type `application/ld+json`. This is the only use of `dangerouslySetInnerHTML` in the apps.

## Consequences
- Good: parsing the output gives back the original data, including text such as `</script><img onerror=...>`.
- Good: unit tests cover keys, nested values, separators and Turkish letters, and an end-to-end test reads the raw HTML and checks that no script text contains `<`.
- Bad: `dangerouslySetInnerHTML` will need a nonce when the content security policy is added.
- Bad: `>` and `&` are not escaped. They are not special inside script data, so this is deliberate.

## Links
- [`json-ld.ts`](../../apps/web/src/lib/json-ld.ts), [`JsonLd.tsx`](../../apps/web/src/components/JsonLd.tsx), [`structured-data.ts`](../../apps/web/src/lib/structured-data.ts)
- Commits `346e2c2`, `6ad28e7`
