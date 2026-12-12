# THEOS SR 5.1.0 • Release checks

12 December 2026

## What was checked for 5.1.0

- Offline build and web bundle verification. Run the commands in README.md to repeat the Node checks. The 5.1.0 suite has 66 tests including all 511 nonempty three-by-three masks, isolated pixels, holes, raw zero DN across bands, NIR-only pixels, tagged NoData, custom mask fill, cancellation, and classic/BigTIFF streamed round-trips.
- In Chromium, the local footprint dialog processed two synthetic sparse four-band UInt16 BigTIFFs of 4,969,152,960 and 10,000,004,096 bytes, including data beyond 32-bit file offsets. Both yielded the expected 200 valid pixels, or 0.000050 km² at 0.5 m. Checked multi-file export, stopping, the full-image Prepare shortcut and transfer to Coverage. The larger test exceeds the service's decimal 10 GB cap and was only a local reader test.
- A separate synthetic before/after pair had 4,295,636 and 17,182,582 valid pixels. Rasterizing each exported WGS84 footprint back with GDAL to the matching projected source grid produced zero differing cells in both cases. Scanned the post-SR file in Quality and confirmed the same inventory. Scoring windows covered 4,200,656 distinct valid pixels. Confirmed CSV, audit JSON, Thai HTML report, registration, comparison and mobile layout.
- Streamed a 4,968,767,256-byte BigTIFF output via the Node writer and reopened it. Tested a 583,201,496-byte TIFF through Chromium using a browser filesystem handle in place of an interactive OS picker. Reopened the result and exported GeoJSON with 200 valid pixels. The OS picker and permission dialogs themselves require local verification.
- Tested the Drive catalogue against simulated responses, including file access denial, sidecar previews and relinking. No files were uploaded to a provider. No live Google sign-in, NaraSpace processing, actual quota usage, or production deployment was performed. These synthetic data checks do not certify an individual image or establish a general file-size guarantee. Complex boundaries, unsupported internal masks or very large source blocks may require preprocessing.

## Prior checks for 5.0.2

Both the normal site and the standalone build opened in English in Chromium with the browser locale set to th-TH. Tested a clean launch, a stored Thai preference, a new tab, a reload, disabled local storage, switching EN and TH across tabs in the portal, and opening the English manual. The separate report language stayed unchanged on UI language changes. A previously selected light theme was preserved.

### Previous automated suite

Run `python build_static.py`, `python build_single.py`, `node --check assets/app.js` and `node --test tests/*.test.js` from the project root. The release run passed 59 tests, with zero skipped, failed, or cancelled (42 existing regression checks plus 11 workflow and 6 catalog checks).

The checks cover AOI parsing and projection, crop and mask round-trips, TIFF sample depth, NoData, georeferencing, pixel counts, native zoom selection, report output, optional quicklooks, metric rules and trained models, settings, offline map data, registry caching, polygon operations and archive link handling.

### Previous browser exercises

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