// Add a filing: a credit analyst uploads an FDD PDF and names the brand. The PDF and a one-row catalogue file
// land in the Unity Catalog volume; the Lakeflow job's file-arrival trigger picks them up, ai_parse_document reads
// the PDF, and the pipeline checks that the document really belongs to that brand before it reaches the registry.
import type { Application, Request } from 'express';
import { z } from 'zod';

interface VolumeHandle {
  upload(path: string, contents: Buffer | string, options?: { overwrite?: boolean }): Promise<void>;
}
interface AppKitWithFiles {
  files(volumeKey: string): VolumeHandle;
  server: { extend(fn: (app: Application) => void): void };
}

const MAX_BYTES = 60 * 1024 * 1024;
const Query = z.object({ brand: z.string().trim().min(2).max(60).regex(/^[\p{L}\p{N} .,'&!+-]+$/u) });

function readBody(req: Request, limit: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (c: Buffer) => {
      size += c.length;
      if (size > limit) {
        reject(new Error('too_large'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function csvCell(v: string): string {
  return `"${v.replace(/"/g, '""')}"`;
}

/** "The Grounds Guys" -> "GROUNDS.?GUYS": tolerant of punctuation and spacing differences on the loan tape. */
function brandPattern(brand: string): string {
  const words = brand.toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 0 && w !== 'THE');
  return words.join('.?');
}

export function setupFddRoutes(appkit: AppKitWithFiles) {
  appkit.server.extend((app) => {
    app.post('/api/fdd/upload', async (req, res) => {
      const parsed = Query.safeParse(req.query);
      if (!parsed.success) {
        res.status(400).json({ error: 'Give the brand name (2-60 characters).' });
        return;
      }
      if (!String(req.headers['content-type'] ?? '').startsWith('application/pdf')) {
        res.status(415).json({ error: 'Only PDF files are accepted.' });
        return;
      }
      let body: Buffer;
      try {
        body = await readBody(req, MAX_BYTES);
      } catch {
        res.status(413).json({ error: 'The file is larger than 60 MB.' });
        return;
      }
      if (body.length < 1024 || body.subarray(0, 5).toString('latin1') !== '%PDF-') {
        res.status(400).json({ error: 'This does not look like a PDF.' });
        return;
      }
      const brand = parsed.data.brand;
      const pattern = brandPattern(brand);
      if (pattern.length < 2) {
        res.status(400).json({ error: 'Give a brand name with letters or numbers.' });
        return;
      }
      const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
      const fileName = `${pattern.replace(/[^A-Z0-9]+/g, '_')}_upload_${stamp}.pdf`;
      const manifest =
        'file_name,expected_brand,sba_name_regex,doc_name_regex,source_archive\n' +
        [fileName, brand, pattern, pattern, 'Uploaded in the credit desk'].map(csvCell).join(',') + '\n';
      try {
        const volume = appkit.files('files');
        await volume.upload(`fdd_pdf/${fileName}`, body, { overwrite: false });
        // the catalogue row lands last: its arrival is what starts the job
        await volume.upload(`fdd_manifest/upload_${stamp}.csv`, manifest, { overwrite: false });
        res.status(201).json({ ok: true, file_name: fileName, brand, bytes: body.length });
      } catch (err) {
        console.error('fdd upload failed:', (err as Error).message);
        res.status(500).json({ error: 'Could not land the file in the volume.' });
      }
    });
  });
}
