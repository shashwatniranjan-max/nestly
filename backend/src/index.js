require('dotenv').config();

const { connectDb } = require('./config/db');
const { requireEnv } = require('./config/env');
const { createApp } = require('./app');

async function main() {
  const port = process.env.PORT ? Number(process.env.PORT) : 3001;
  if (Number.isNaN(port)) throw new Error(`Invalid PORT: ${process.env.PORT}`);

  // Fail fast for required config
  requireEnv('MONGODB_URI');
  requireEnv('JWT_SECRET');
  requireEnv('CLOUDINARY_CLOUD_NAME');
  requireEnv('CLOUDINARY_API_KEY');
  requireEnv('CLOUDINARY_API_SECRET');

  await connectDb();

  const app = createApp();
  app.listen(port, () => {
    // eslint-disable-next-line no-console
    console.log(`Backend listening on http://localhost:${port}`);
  });
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Fatal error while starting server:', err);
  process.exit(1);
});

