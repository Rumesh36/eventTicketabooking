# Test Report

## GitHub Actions verification

**Result: PASS** — workflow run [#3](https://github.com/Rumesh36/eventTicketabooking/actions/runs/49095469344) for commit `f0f1403ee645158ec04ae26f0fbaab5a4f68fb69`.

- Environment: GitHub-hosted Ubuntu runner, Node.js 20.20.2, npm 10.8.2
- Backend command: `npm test` (from `server/`)
- Backend result: **3 test suites passed; 10 tests passed; 0 failed**
- Frontend command: `npm run build` (from `client/`)
- Frontend result: **Vite production build passed**
- Coverage: Not yet measured; run `npm run test:coverage` locally to generate a coverage report.
- Manual browser/database integration testing: Not yet performed.

## Dependency audit note

The backend `npm install` step reported 24 dependency vulnerabilities (20 moderate, 4 critical) in its installed dependency tree. Review with `npm audit` and apply compatible updates before production deployment. Do not blindly run `npm audit fix --force`.

## Reproduce

```bash
cd server
npm install
npm test
npm run test:coverage

cd ../client
npm install
npm run build
```

The application uses persistent MongoDB through `MONGODB_URI`. `mongodb-memory-server` is used only as an isolated test fixture.
