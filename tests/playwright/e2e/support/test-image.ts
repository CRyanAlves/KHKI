import { resolve } from 'node:path';

export function testImage(name: 'anexo-01.jpg' | 'anexo-02.jpg' = 'anexo-01.jpg'): string {
  return resolve(__dirname, '../../../../data/demo-regional/images', name);
}
