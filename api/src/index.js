// Entry point: reads configuration from the environment and starts the API.
const { createApp } = require('./server');

const port = Number(process.env.PORT || 3000);
const dbPath = process.env.DB_PATH || './data/navy.db';
const adminToken = process.env.ADMIN_TOKEN || '';

if (!adminToken) {
  console.warn('ADMIN_TOKEN is not set: quote queries are disabled until it is configured.');
}

const app = createApp({ dbPath, adminToken });
app.server.listen(port, () => console.log(`Navy Travels API listening on port ${port}, database ${dbPath}`));

function shutdown() {
  app.server.close(() => {
    app.close();
    process.exit(0);
  });
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
