import { createApp, analytics, genie, lakebase, server } from '@databricks/appkit';
import { setupQueueRoutes } from './routes/queue-routes';

createApp({
  plugins: [analytics(), genie(), lakebase(), server()],
  async onPluginsReady(appkit) {
    setupQueueRoutes(appkit);
  },
}).catch(console.error);
