import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { NextApiRequest, NextApiResponse } from 'next';
import { strToU8, zipSync } from 'fflate';

export default function example(_req: NextApiRequest, res: NextApiResponse) {
  const page = readFileSync(join(process.cwd(), 'public', 'hospital-example.html'), 'utf8');
  const html = page
    .replace(/<style>[\s\S]*?<\/style>/, '<link rel="stylesheet" href="style.css">')
    .replace(/<script>[\s\S]*?<\/script>/, '<script src="app.js"></script>');
  const files = {
    'index.html': strToU8(html),
    'style.css': strToU8(page.split('<style>')[1].split('</style>')[0]),
    'app.js': strToU8(page.split('<script>')[1].split('</script>')[0]),
  };
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', 'attachment; filename="hospital-example.zip"');
  res.send(Buffer.from(zipSync(files)));
}
