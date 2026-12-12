# THEOS SR 5.0.2 • Release checks

12 December 2026

## Default language in 5.0.2

Both the normal site and the standalone build opened in English in Chromium with the browser locale set to th-TH. Tested a clean launch, a stored Thai preference, a new tab, a reload, disabled local storage, switching EN and TH across tabs in the portal, and opening the English manual. The separate report language stayed unchanged on UI language changes. A previously selected light theme was preserved.

## Automated suite

Run `python build_static.py`, `python build_single.py`, `node --check assets/app.js` and `node --test tests/*.test.js` from the project root. The release run passed 59 tests, with zero skipped, failed, or cancelled (42 existing regression checks plus 11 workflow and 6 catalog checks).

The checks cover AOI parsing and projection, crop and mask round-trips, TIFF sample depth, NoData, georeferencing, pixel counts, native zoom selection, report output, optional quicklooks, metric rules and trained models, settings, offline map data, registry caching, polygon operations and archive link handling.

## Browser exercises

Chromium was used to open the packaged HTML directly and to exercise a simulated HTTPS deployment. The following checks used synthetic imagery and controlled test records.

| Workflow | Observed result |
| --- | --- |
| GeoTIFF in Prepare | A 480 × 384 RGB 16-bit image in EPSG:32647 at 0.5 m spacing returned 184,320 valid pixels and 0.046080 km². Valid GeoJSON exported from Prepare. |
| Coverage | An existing result covered 0–50% of the scene. A reservation covered 25–75%. An additional record for another acquisition covered the whole scene. The breakdown was 50% processed, 25% additionally reserved and 25% remaining. |
| Remainder | The remaining GeoJSON was exported. Returning the selection to Prepare yielded 46,080 valid pixels or 0.011520 km². A further box drawn on the map updated the selection. |
| QC and reporting | NIQE, BRISQUE and PIQE all produced finite scores with offline parameters. A 2/3 result passed under the default policy. Exported audit JSON, a report with a quicklook, a JPEG and a GeoJSON. |
| Compare and crop | Verified native-source display at 4800% in the synthetic example. Saved a split PNG, an individual JPEG, a converted 8-bit crop and a circular valid footprint. |
| Layout and help | Checked the main views at desktop width and 390 CSS pixels. Opened the built-in manual and switched it from Thai to English. Offline path used no HTTP requests. |
| Simulated Drive | Verified mock sign-in, ordinary refresh, cache reuse, changed records, duplicate names, manual linking, restricted download, direct Archive browsing, failed refresh with HTTP 403 and disconnect. |

## Catalog preview checks in 5.0.1

- A controlled Drive fixture displayed all four Reserved cards after selecting a fourth TIFF via Link file. The cases included a TIFF without a sidecar, a large TIFF, a JPEG returned as application/octet-stream and a broken JPEG followed by a successful TIFF read.
- A virtual 10,000 × 10,000, RGB 16-bit TIFF without overviews required two partial reads within the 6 MiB automatic TIFF budget. A separate TIFF with a reduced-resolution image returned a full-scene preview.
- Confirmed the explicit full-scene action on a 9.7 MiB synthetic TIFF, enlarged display, saving an actual small JPG, cached redraws and clearing results on disconnect.
- The raw Archive browser handled a restricted item, a simulated HTTP 403 and a server ignoring Range. The restricted item sent no content requests. The requester did not accept a full-body HTTP 200 in response to a partial read.
- These tests exercised a simulated HTTPS origin and mock Google API using isolated local data. No live account or customer image was used.

## Operational checks still required

- Test the published HTTPS origin with accounts that have the intended OAuth and folder permissions. Verify a small known product, a restricted file and the intended Registry update procedure. This release did not use real Drive accounts, change permissions or publish a website.
- Review the configured pass rule against the team's approved QC protocol, compare against reference scenes, and test representative large production GeoTIFFs. These browser exercises do not certify metric equivalence or production capacity.
- Check provider-specific mask handling and quota accounting before submitting work. The map supports planning. It cannot enforce concurrent reservations or determine a provider's actual charges.

