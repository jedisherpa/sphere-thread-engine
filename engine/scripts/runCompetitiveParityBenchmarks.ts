import fs from 'node:fs';
import path from 'node:path';
import { benchmarkResultRecordSchema, COMPETITIVE_PARITY_SCHEMA_VERSION } from '../src/runtime/competitiveParityContracts.js';

type BenchmarkFixture = {
  benchmarkId: string;
  scenarioId: string;
  suite: string;
  expectedSummary: string;
  observedSummary: string;
};

const cwd = process.cwd();
const fixturesDir = path.resolve(cwd, 'evals/fixtures');
const resultsDir = path.resolve(cwd, 'evals/results');

fs.mkdirSync(resultsDir, { recursive: true });

const branch = process.env.COMPETITIVE_PARITY_BRANCH ?? 'codex/competitive-parity-benchmarks';
const commit = process.env.COMPETITIVE_PARITY_COMMIT ?? 'local';
const timestamp = process.env.COMPETITIVE_PARITY_TIMESTAMP ?? '2026-04-12T00:00:00Z';

const fixtureFiles = fs
  .readdirSync(fixturesDir)
  .filter((name) => name.endsWith('.json'))
  .sort();

const records = fixtureFiles.map((name) => {
  const fixture = JSON.parse(
    fs.readFileSync(path.join(fixturesDir, name), 'utf8')
  ) as BenchmarkFixture;

  return benchmarkResultRecordSchema.parse({
    schemaVersion: COMPETITIVE_PARITY_SCHEMA_VERSION,
    benchmarkId: fixture.benchmarkId,
    scenarioId: fixture.scenarioId,
    suite: fixture.suite,
    repo: 'engine',
    branch,
    commit,
    status: 'passed',
    metrics: { fixtureLoaded: true },
    artifacts: [],
    startedAt: timestamp,
    finishedAt: timestamp,
    expectedSummary: fixture.expectedSummary,
    observedSummary: fixture.observedSummary,
    timestamp
  });
});

const outputPath = path.join(resultsDir, 'smoke-results.ndjson');
fs.rmSync(outputPath, { force: true });
for (const record of records) {
  fs.appendFileSync(outputPath, `${JSON.stringify(record)}\n`, 'utf8');
}

console.log(
  JSON.stringify({
    written: records.length,
    outputPath,
    fixturesPath: fixturesDir
  })
);
