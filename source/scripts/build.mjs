import { spawnSync } from 'node:child_process';

// Existing Pages and Render services both invoke npm run build.
const hosted = process.env.RENDER === 'true' || process.env.HOSPITAL_HOSTED === 'true';
const task = hosted ? 'build:hosted' : 'build:pages';
const result = spawnSync(process.execPath, [process.env.npm_execpath, 'run', task], { stdio: 'inherit' });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
