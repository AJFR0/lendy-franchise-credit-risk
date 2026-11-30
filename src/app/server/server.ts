import { createApp, analytics, files, genie, lakebase, server } from '@databricks/appkit';
import { setupFddRoutes } from './routes/fdd-routes';
import { setupQueueRoutes } from './routes/queue-routes';

// a single PDF directly inside fdd_pdf/: no sub-folders, no path tricks, nothing else in the volume
const FILED_PDF = /^\/?fdd_pdf\/[A-Za-z0-9._-]+\.pdf$/i;

createApp({
  plugins: [
    analytics(),
    genie(),
    lakebase(),
    // The landing volume stays closed to listing, deleting and generic upload: filings are added only through
    // /api/fdd/upload (which runs as the app). One read is allowed: downloading a filed FDD PDF by its name,
    // so the filing page can show the document next to what was extracted from it.
    files({
      volumes: {
        files: {
          policy: (action, resource, user) =>
            (action === 'upload' && !!user.isServicePrincipal) || (action === 'download' && FILED_PDF.test(resource.path)),
        },
      },
    }),
    server(),
  ],
  async onPluginsReady(appkit) {
    setupQueueRoutes(appkit);
    setupFddRoutes(appkit);
    appkit.server.extend((app) => {
      app.get('/api/whoami', (req, res) => {
        const h = (name: string) => {
          const v = req.headers[name];
          return typeof v === 'string' && v.length > 0 ? v : null;
        };
        res.json({ email: h('x-forwarded-email'), user: h('x-forwarded-user') });
      });
    });
  },
}).catch(console.error);
