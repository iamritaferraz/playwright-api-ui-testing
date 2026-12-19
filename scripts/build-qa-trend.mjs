import { readFile, mkdir, writeFile } from 'node:fs/promises';

const resultsPath = 'test-results/results.json';
const historyPath = process.env.QA_HISTORY_PATH ?? 'test-results/qa-history.json';
const outputDirectory = 'site';

const report = JSON.parse(await readFile(resultsPath, 'utf8'));
let historyJson;
try {
  historyJson = await readFile(historyPath, 'utf8');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
  historyJson = '[]';
}
const priorHistory = JSON.parse(historyJson);
if (!Array.isArray(priorHistory)) {
  throw new TypeError('QA trend history must be a JSON array.');
}
for (const run of priorHistory) {
  if (
    typeof run !== 'object' ||
    run === null ||
    typeof run.timestamp !== 'string' ||
    typeof run.branch !== 'string' ||
    typeof run.commit !== 'string' ||
    typeof run.url !== 'string' ||
    (run.url !== '' && !run.url.startsWith('https://github.com/')) ||
    !Number.isFinite(run.passRate) ||
    run.passRate < 0 ||
    run.passRate > 100 ||
    !Number.isFinite(run.total) ||
    !Number.isFinite(run.passed) ||
    !Number.isFinite(run.failed) ||
    !Number.isFinite(run.flaky) ||
    !Number.isFinite(run.skipped)
  ) {
    throw new TypeError('QA trend history contains an invalid run record.');
  }
}

const stats = report.stats;
const passed = Number(stats.expected ?? 0);
const failed = Number(stats.unexpected ?? 0);
const skipped = Number(stats.skipped ?? 0);
const flaky = Number(stats.flaky ?? 0);
const total = passed + failed + skipped + flaky;

const currentRun = {
  timestamp: new Date().toISOString(),
  runId: process.env.GITHUB_RUN_ID ?? 'local',
  runNumber: process.env.GITHUB_RUN_NUMBER ?? 'local',
  branch: process.env.GITHUB_REF_NAME ?? 'local',
  commit: (process.env.GITHUB_SHA ?? 'local').slice(0, 7),
  url:
    process.env.GITHUB_REPOSITORY && process.env.GITHUB_RUN_ID
      ? `https://github.com/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`
      : '',
  passed,
  failed,
  skipped,
  flaky,
  total,
  passRate: total === 0 ? 0 : Math.round((passed / total) * 100),
};

const history = [...priorHistory, currentRun].slice(-100);
await mkdir(outputDirectory, { recursive: true });
await writeFile(`${outputDirectory}/history.json`, `${JSON.stringify(history, null, 2)}\n`);

const chartWidth = 760;
const chartHeight = 180;
const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (character) => {
    const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return entities[character];
  });

const chartPoints = history.map((run, index) => {
  const x = history.length === 1 ? chartWidth / 2 : (index / (history.length - 1)) * chartWidth;
  const y = chartHeight - 10 - (Number(run.passRate) / 100) * (chartHeight - 20);
  return { x, y, run };
});
const points = chartPoints.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
const markers = chartPoints
  .map(
    ({ x, y, run }) => `<circle class="trend-point" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5">
        <title>${escapeHtml(run.branch)} ${escapeHtml(run.passRate)}% pass rate</title>
      </circle>`,
  )
  .join('\n');

const rows = [...history]
  .reverse()
  .map(
    (run) => `<tr>
      <td>${escapeHtml(new Date(run.timestamp).toLocaleString('en', { timeZone: 'UTC' }))} UTC</td>
      <td>${escapeHtml(run.branch)}</td>
      <td>${escapeHtml(run.commit)}</td>
      <td>${escapeHtml(run.passed)}/${escapeHtml(run.total)} (${escapeHtml(run.passRate)}%)</td>
      <td>${escapeHtml(run.failed)}</td>
      <td>${escapeHtml(run.flaky)}</td>
      <td>${escapeHtml(run.skipped)}</td>
      <td>${run.url ? `<a href="${escapeHtml(run.url)}">workflow</a>` : 'local'}</td>
    </tr>`,
  )
  .join('\n');

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Playwright QA test trends</title>
  <style>
    body { font: 16px/1.5 system-ui, sans-serif; margin: 2rem auto; max-width: 1000px; padding: 0 1rem; color: #24292f; }
    h1 { margin-bottom: .25rem; }
    .chart { border: 1px solid #d0d7de; padding: 1rem; border-radius: 6px; margin: 1.5rem 0; }
    svg { display: block; width: 100%; height: auto; overflow: visible; }
    .axis { stroke: #d0d7de; stroke-width: 1; }
    .trend { fill: none; stroke: #0969da; stroke-width: 3; }
    .trend-point { fill: #0969da; stroke: white; stroke-width: 2; }
    table { border-collapse: collapse; width: 100%; }
    th, td { border-bottom: 1px solid #d8dee4; padding: .6rem; text-align: left; }
    th { background: #f6f8fa; }
  </style>
</head>
<body>
  <h1>Playwright QA test trends</h1>
  <p>Latest run: ${escapeHtml(currentRun.passed)} passed, ${escapeHtml(currentRun.failed)} failed, ${escapeHtml(currentRun.flaky)} flaky, ${escapeHtml(currentRun.skipped)} skipped.</p>
  <section class="chart" aria-label="Pass rate trend">
    <h2>Pass rate (last ${history.length} runs)</h2>
    <svg viewBox="0 0 ${chartWidth} ${chartHeight}" role="img" aria-label="Line chart showing test pass rate by run">
      <line class="axis" x1="0" y1="0" x2="${chartWidth}" y2="0"></line>
      <line class="axis" x1="0" y1="${chartHeight / 2}" x2="${chartWidth}" y2="${chartHeight / 2}"></line>
      <line class="axis" x1="0" y1="${chartHeight}" x2="${chartWidth}" y2="${chartHeight}"></line>
      <polyline class="trend" points="${points}"></polyline>
      ${markers}
    </svg>
    ${history.length === 1 ? '<p>A point represents the first recorded run; a trend line appears as more runs are recorded.</p>' : ''}
    <p>Runs are retained in <a href="history.json">history.json</a>.</p>
  </section>
  <h2>Run history</h2>
  <table>
    <thead><tr><th>Time (UTC)</th><th>Branch</th><th>Commit</th><th>Passed</th><th>Failed</th><th>Flaky</th><th>Skipped</th><th>Details</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
</body>
</html>
`;

await writeFile(`${outputDirectory}/index.html`, html);
