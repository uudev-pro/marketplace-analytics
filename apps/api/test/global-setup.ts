import { execFileSync } from 'node:child_process';
import type { TestProject } from 'vitest/node';

export default function setup({ config }: TestProject): void {
  execFileSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
    env: { ...process.env, ...config.env },
    stdio: 'pipe',
  });
}
