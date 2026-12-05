# Asset Bridge

A keyed, multi-source reconciliation engine with a field-by-field diff tree. Synthetic warehouse, catalog and planning snapshots demonstrate unit conversion, zero stock, nulls, absent records, missing fields and duplicate keys. Node.js 22+, offline, no dependencies.

## Run

```sh
cd assetbridge
npm test
npm start
```

Open http://127.0.0.1:4413. Override with `PORT=4513 npm start`. No installation required.

Edit the JSON source snapshots and mappings, run, and expand asset rows. Each field shows canonical typed values, source paths and conversions, plus every pairwise comparison. Exceptions expand initially. Import JSON or restore the last input. Any edit invalidates existing results. Export the full input/result as JSON or a deterministic flattened CSV.

## Schema and semantics

Input contains `fields` and 2–10 `sources`. A field has a unique `name`, `type` (`number`, `string`, or `boolean`), and optional `absoluteTolerance` / `relativeTolerance` for numeric comparisons. Each source has a unique `name`, dotted `key` path, `rows`, and `mapping` keyed by field name. Each mapping specifies a dotted `path`; numeric mappings may set `scale` and `offset`.

Example mapping: `"massKg": { "path": "measurements.grams", "scale": 0.001 }`. Values are converted as `value * scale + offset`. Missing mapping is a schema error. Missing data at a valid path is a reconciliation finding. Keys must be nonempty strings; no normalization or fuzzy joining is performed. The union of source keys is sorted lexically.

Cell states are `missing-record`, `missing`, `null`, `value`, `invalid`, and `duplicate`. Zero never becomes missing or null. Two explicit nulls match, but two absent fields do not. Missing records, missing fields, invalid typed values, and duplicates always cause an exception. Duplicate keys retain all converted candidates; even identical duplicate records are unresolved.

Numeric fields accept finite numbers or decimal/exponent strings. Blank strings, booleans, hexadecimal strings and nonnumeric text are invalid. Strings remain strict strings. Boolean fields accept booleans and exact strings `"true"` / `"false"`. Other coercions are not performed. Conversion overflow becomes invalid.

Every source pair must match for a field to match. Numeric comparison uses:

```text
abs(a - b) <= max(absoluteTolerance, relativeTolerance * max(abs(a), abs(b)))
```

Defaults are zero. Equality is inclusive at the boundary. Pairwise comparison avoids treating tolerance as transitive. String and boolean comparisons use exact typed equality. An asset matches only when every configured field matches. No source is privileged as a winner and no destination records are changed.

## API and persistence

- `GET /api/health`: project slug `assetbridge` and status.
- `GET /api/presets`: synthetic input.
- `POST /api/run`: input JSON → metrics, sorted asset rows, cell states, comparison reasons.
- `POST /api/export.csv`: input → UTF-8 quoted CSV, one row per asset/field/source.
- `GET /api/saved`: last successful input/result, or 404.

CSV columns: key, field, status, source, kind, value, explanation. CSV distinguishes null and missing through the kind column. The full duplicate candidates and pairwise comparison evidence are available in JSON. Field and source order follows the input; asset order is lexical. Source row order does not affect results unless duplicate candidate ordering changes.

Successful runs save `.artifacts/last-run.json` through a temporary-file rename, serialized in the server process. Requests are capped at 1 MB and each source at 20,000 rows. No external connections or packages are used.

## Limits

This compares in-memory snapshots, not live systems. It does not parse CSV input, infer units, normalize identifiers, repair duplicates, apply changes, handle nested array selection, or support dates/currencies/decimal arithmetic. Dotted paths cannot address literal dots in property names. JavaScript binary floating-point arithmetic applies; choose tolerances deliberately. There is no business-specific null policy, source precedence, incremental diff or schema evolution. UI rendering and all-pairs comparisons are intended for small interactive datasets. Persistence retains one last run with no cross-process locking.

## Convenience launchers

From this directory, `./run.sh` starts this project and `./test.sh` runs its native test suite. These scripts change to their own directory, so they also work when invoked by absolute path.

## License

MIT. See `LICENSE`.
