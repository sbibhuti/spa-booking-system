const { createProxyMiddleware } = require('http-proxy-middleware');

const target =
  process.env.REACT_APP_API_PROXY_TARGET || process.env.REACT_APP_API_BASE_URL;

module.exports = function setupProxy(app) {
  if (!target) return;

  app.use(
    '/api',
    createProxyMiddleware({
      target,
      changeOrigin: true,
      secure: false,
    })
  );
};
