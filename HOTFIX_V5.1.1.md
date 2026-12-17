# Persistent Catalog Hotfix v5.1.1

Deploy by extracting this ZIP into the existing GitHub Pages repository root, replacing matching files, committing and pushing. No server or OAuth client change required. Refresh the published page and use Save links only or Save & connect. A successful online refresh creates the initial cache.

Catalog records, archive metadata and manual links are saved in browser localStorage, scoped to the OAuth client and two folder IDs. No access tokens or image bytes are persisted. Expiry and HTTP 401 preserve the last snapshot; offline records are unverified and downloads require renewed authorization. Explicit Disconnect or Reset clears the cache; saved folder settings survive Disconnect. Only use on trusted devices: cached metadata is visible to users of the same browser profile. Browser storage limits may prevent saving very large catalogs; an error is displayed. No cross-device sharing is provided. Upload exported link GeoJSON to Registry for shared links.

Verification: npm test, 67 passing, including mocked OAuth/Drive 401, reload, offline archive listing, save-only and explicit cache purge. Live Google OAuth and deployment not tested.
