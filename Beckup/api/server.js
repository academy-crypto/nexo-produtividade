// Vercel Serverless Function wrapper for Express
const path = require('path');

// Dynamically import the compiled server
let handler;

module.exports = async (req, res) => {
  if (!handler) {
    // Load the compiled server on first request
    const serverPath = path.join(__dirname, '../dist/server.cjs');
    try {
      handler = require(serverPath);
    } catch (error) {
      console.error('Failed to load server:', error);
      return res.status(500).json({ error: 'Server initialization failed' });
    }
  }
  
  // Let Express handle the request
  return handler(req, res);
};
