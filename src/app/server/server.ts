import { createApp, analytics, files, genie, lakebase, server } from '@databricks/appkit';
import { setupFddRoutes } from './routes/fdd-routes';
import { setupQueueRoutes } from './routes/queue-routes';

createApp({
  plugins: [
    analytics(),
    genie(),
    lakebase(),
    // The landing volume is write-only for this app, and only through /api/fdd/upload (which runs as the app).
    // The plugin's generic file routes are closed to users: no listing, reading or deleting raw files.
    files({ volumes: { files: { policy: (action, _resource, user) => action === 'upload' && !!user.isServicePrincipal } } }),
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
