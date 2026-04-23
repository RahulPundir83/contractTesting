/**
 * Minimal “real” API for Step 3 (provider).
 * This is what the pact file will be checked against.
 */

const express = require("express");

function createApp() {
  const app = express();

  app.get("/users/1", (req, res) => {
    res.status(200).json({ id: 1, name: "Ada" });
  });

  return app;
}

function listen(port = 4010) {
  const app = createApp();
  return new Promise((resolve) => {
    const server = app.listen(port, () => resolve(server));
  });
}

module.exports = { createApp, listen };
