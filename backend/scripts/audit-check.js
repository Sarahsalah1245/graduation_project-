/**
 * SEC-30 / TC-SEC-035 gate: fails on any High/Critical production advisory that is not in the
 * accepted-exception list below. Each exception needs a reason and a review date (docs/DECISIONS.md IMP-14).
 * Usage: npm audit --omit=dev --json | node scripts/audit-check.js
 */
const ACCEPTED = {
  // Prisma 6 CLI config loader (@prisma/config). Build-time tool only: never processes API request input.
  // Fix requires the Prisma 7 major migration. Review by 2027-01-31.
  'GHSA-ggr8-5vv4-36mx': 'deepmerge-ts via @prisma/config (build-time only)',
  'GHSA-7589-6fvf-x4pw': 'effect via @prisma/config (build-time only)',
};

let input = '';
process.stdin.on('data', (d) => (input += d));
process.stdin.on('end', () => {
  const report = JSON.parse(input);
  const blocking = [];
  for (const [name, v] of Object.entries(report.vulnerabilities ?? {})) {
    if (!['high', 'critical'].includes(v.severity)) continue;
    for (const via of v.via) {
      if (typeof via === 'string') continue; // transitive pointer; the root advisory is listed on its own package
      const id = (via.url ?? '').split('/').pop();
      if (!ACCEPTED[id]) blocking.push(`${name}: ${via.title} (${id})`);
    }
  }
  if (blocking.length) {
    console.error('Blocking vulnerabilities:\n' + blocking.join('\n'));
    process.exit(1);
  }
  console.log('No blocking High/Critical vulnerabilities (accepted exceptions: ' + Object.keys(ACCEPTED).join(', ') + ')');
});
