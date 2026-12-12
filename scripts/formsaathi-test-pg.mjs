// Asli PostgreSQL par DB + API tests. Ek KHAALI test server ka URL dein (production/AIVEXA ka nahi!):
//   FS_TEST_PG=postgres://postgres:pass@localhost:5432/postgres npm run test:formsaathi:pg
// Har test apna naya database `fs_test_*` banata hai.
import { spawnSync } from 'node:child_process';
if (!process.env.FS_TEST_PG) {
  console.error('FS_TEST_PG set karein (khaali local/test Postgres ka URL). Production DB ka URL kabhi na dein.');
  process.exit(1);
}
const r = spawnSync('npx', ['vitest', 'run', '--config', 'vitest.formsaathi.config.ts', 'tests/formsaathi/db.test.ts', 'tests/formsaathi/api.test.ts', 'tests/formsaathi/auth.test.ts'], { stdio: 'inherit', shell: process.platform === 'win32' });
process.exit(r.status ?? 1);
