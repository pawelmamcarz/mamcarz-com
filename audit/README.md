# Public UX preview

Run from the audit directory with the site’s pinned Wrangler.

    node --test test.mjs
    ../node_modules/.bin/wrangler dev --local
    ../node_modules/.bin/wrangler deploy

This independent Worker serves the bilingual landing page, an offline sample and a POST endpoint for consented public pages. It has no chat, mail, payment, AI or Browser Run binding. The product site links to it in each language.

The endpoint accepts an HTTPS page without credentials, custom ports, query or fragment. It uses Cloudflare public fetch, checks redirects and restricts external stylesheets to the same origin. HTMLRewriter discards scripts and strips attribute values such as form values and link destinations. Do not send private URLs. Public document text and CSS go to the requesting browser. A sandboxed, network-restricted frame rebuilds a subset of the document and measures two widths. Dynamic pages, missing assets and complex selectors can give different results. A finding is a lead for manual review.

Rate limits are per Cloudflare location, not a billing cap. The sample avoids the audit endpoint. Analytics Engine writes event names only. Compare install_clicked to audit_completed as a ratio of events. Clicks do not establish installations, and analytics can be blocked or spoofed.
