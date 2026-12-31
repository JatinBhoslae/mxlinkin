# Local performance comparison

| Concurrency | Audit result | Fix-pass result |
| --- | --- | --- |
| 10 | Mean 8671.7ms, p95 8717.6ms, 1.1 req/s, 0.0% errors | Mean 637.9ms, p95 840.0ms, 11.8 req/s, 0.0% errors |
| 50 | Mean 4439.8ms, p95 5227.0ms, 9.5 req/s, 0.0% errors | Mean 3852.7ms, p95 4501.2ms, 11.0 req/s, 0.0% errors |
| 100 | Mean 6509.9ms, p95 8489.4ms, 11.7 req/s, 0.0% errors | Mean 3074.4ms, p95 3721.0ms, 26.4 req/s, 0.0% errors |

The measurements cover GET /api/auth/session on separate local development runs with different compile and background work. They do not establish a causal performance improvement or production capacity.
