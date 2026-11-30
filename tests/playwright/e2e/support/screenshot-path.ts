import { resolve } from 'node:path';

export function screenshotPath(name: string): string {
  return resolve(__dirname, '../../results/screenshots', name);
}
