const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const { errorHandler } = require('./middleware/errorHandler');
const publicRoutes = require('./routes/public');
const adminRoutes = require('./routes/admin');

function createApp() {
  const app = express();

  app.use(
    cors({
      origin: process.env.CORS_ORIGIN || '*',
      credentials: true,
    }),
  );
  app.use(morgan('dev'));
  app.use(express.json({ limit: '2mb' }));

  // Public routes
  app.use('/api', publicRoutes);

  // Admin routes
  app.use('/api/admin', adminRoutes);

  // Catch-all 404
  app.use((_req, res) => {
    res.status(404).json({ error: { message: 'Not found' } });
  });

  // Central error handler
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };

