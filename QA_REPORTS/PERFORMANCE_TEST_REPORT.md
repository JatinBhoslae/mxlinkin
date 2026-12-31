# Local performance test report

The load runner performs single bursts of 10, 50 and 100 anonymous requests to the local Auth.js session endpoint. These measurements represent a development server during an audit, with possible compilation and machine contention. CPU and server RSS were not sampled. They establish neither sustained throughput nor production capacity. Database-heavy queries, authenticated traffic, media delivery and long-running resource growth remain untested.

| Test ID | Module | Feature | Expected Result | Actual Result | Status | Severity | Evidence |
|---|---|---|---|---|---|---|---|
| PERF-10 | Performance | GET /api/auth/session, 10 concurrent requests | Collect latency, throughput, and error rate | Mean 15011.5ms, p95 15019.7ms, 0.6 req/s, 100.0% errors | FAIL | Medium |  |
| PERF-50 | Performance | GET /api/auth/session, 50 concurrent requests | Collect latency, throughput, and error rate | Mean 22683.6ms, p95 25597.4ms, 1.9 req/s, 100.0% errors | FAIL | Medium |  |
| PERF-100 | Performance | GET /api/auth/session, 100 concurrent requests | Collect latency, throughput, and error rate | Mean 11908.6ms, p95 15636.5ms, 6.2 req/s, 100.0% errors | FAIL | Medium |  |
| IS-PERF-10 | Performance | GET /api/auth/session, 10 concurrent requests | Collect latency, throughput, and error rate | Mean 15010.1ms, p95 15014.0ms, 0.7 req/s, 100.0% errors (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/http-isolated.json |
| IS-PERF-50 | Performance | GET /api/auth/session, 50 concurrent requests | Collect latency, throughput, and error rate | Mean 15530.7ms, p95 15805.9ms, 3.1 req/s, 100.0% errors (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/http-isolated.json |
| IS-PERF-100 | Performance | GET /api/auth/session, 100 concurrent requests | Collect latency, throughput, and error rate | Mean 12263.8ms, p95 12696.2ms, 7.8 req/s, 100.0% errors (first QA mirror did not discover the application routes) | BLOCKED | — | evidence/http-isolated.json |
| QA-PERF-10 | Performance | GET /api/auth/session, 10 concurrent requests | Collect latency, throughput, and error rate | Mean 816.6ms, p95 826.9ms, 11.8 req/s, 0.0% errors | PASS | — | evidence/http-copied.json |
| QA-PERF-50 | Performance | GET /api/auth/session, 50 concurrent requests | Collect latency, throughput, and error rate | Mean 4613.3ms, p95 4857.2ms, 10.1 req/s, 0.0% errors | PASS | — | evidence/http-copied.json |
| QA-PERF-100 | Performance | GET /api/auth/session, 100 concurrent requests | Collect latency, throughput, and error rate | Mean 14261.0ms, p95 14460.6ms, 6.8 req/s, 0.0% errors | PASS | — | evidence/http-copied.json |
| PERF-CPU | Performance | Server CPU, RSS, query latency and extended load | Server-side metrics collected under representative workload | No server-side instrumentation or sustained authenticated workload measured | NOT TESTED | ? |  |
## December 13 current checkout audit

The original section above records the earlier audit baseline. The tables below record this checkout and are counted separately. A passing smoke check establishes only the assertion listed. The first-pass admin smoke observes the initial route before hydration. The separate hydrated check is the applicable sign-in redirect result and neither check establishes admin API data exposure.

| Test ID | Module | Feature | Expected Result | Actual Result | Status | Severity | Evidence |
|---|---|---|---|---|---|---|---|
| PERF-10 | Performance | GET /api/auth/session, 10 concurrent requests | Collect latency, throughput, and error rate | Mean 8671.7ms, p95 8717.6ms, 1.1 req/s, 0.0% errors | PASS | â€” | evidence/http-current.json |
| PERF-50 | Performance | GET /api/auth/session, 50 concurrent requests | Collect latency, throughput, and error rate | Mean 4439.8ms, p95 5227.0ms, 9.5 req/s, 0.0% errors | PASS | â€” | evidence/http-current.json |
| PERF-100 | Performance | GET /api/auth/session, 100 concurrent requests | Collect latency, throughput, and error rate | Mean 6509.9ms, p95 8489.4ms, 11.7 req/s, 0.0% errors | PASS | â€” | evidence/http-current.json |

The test uses a local development server and a single endpoint. Build overhead, concurrent QA tools and machine load affect results. Production capacity, CPU attribution, sustained throughput and database plans remain unverified.
