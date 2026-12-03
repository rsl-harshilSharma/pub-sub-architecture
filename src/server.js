const fs = require("node:fs/promises");
const http = require("node:http");
const path = require("node:path");
const { createEventBus, USER_REGISTERED } = require("./eventBus");
const { subscribeToRegistrations: subscribeEmailService } = require("./subscribers/emailService");
const { subscribeToRegistrations: subscribeAuditService } = require("./subscribers/auditService");

const PUBLIC_DIR = path.join(__dirname, "..", "public");
const MAX_BODY_BYTES = 10 * 1024;
const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
};

function sendJson(response, statusCode, data) {
  response.writeHead(statusCode, { "content-type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(data));
}

async function readJsonBody(request) {
  const chunks = [];
  let totalBytes = 0;

  for await (const chunk of request) {
    totalBytes += chunk.length;
    if (totalBytes > MAX_BODY_BYTES) {
      const error = new Error("Request body is too large.");
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    const error = new Error("Request body must be valid JSON.");
    error.statusCode = 400;
    throw error;
  }
}

function createServer({ logger = console.log } = {}) {
  const eventBus = createEventBus();
  subscribeEmailService(eventBus, logger);
  subscribeAuditService(eventBus, logger);

  const server = http.createServer(async (request, response) => {
    const requestUrl = new URL(request.url || "/", "http://localhost");

    if (requestUrl.pathname === "/api/health" && request.method === "GET") {
      sendJson(response, 200, { status: "ok" });
      return;
    }

    if (requestUrl.pathname === "/api/register") {
      if (request.method !== "POST") {
        response.writeHead(405, { allow: "POST" });
        response.end();
        return;
      }

      const contentType = (request.headers["content-type"] || "").split(";")[0].trim();
      if (contentType !== "application/json") {
        sendJson(response, 415, { error: "Content-Type must be application/json." });
        return;
      }

      try {
        const body = await readJsonBody(request);
        const name = typeof body.name === "string" ? body.name.trim() : "";
        const email = typeof body.email === "string" ? body.email.trim() : "";

        if (!name || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          sendJson(response, 400, {
            error: "Enter a name (up to 100 characters) and a valid email address.",
          });
          return;
        }

        const user = { name, email, registeredAt: new Date().toISOString() };
        eventBus.publish(USER_REGISTERED, user);
        sendJson(response, 201, {
          message: "Registration successful.",
          event: USER_REGISTERED,
          user: { name: user.name, email: user.email },
        });
      } catch (error) {
        if (error.statusCode) {
          sendJson(response, error.statusCode, { error: error.message });
          return;
        }
        logger(`Registration request failed: ${error.message}`);
        sendJson(response, 500, { error: "Registration could not be completed." });
      }
      return;
    }

    if (request.method !== "GET") {
      response.writeHead(405, { allow: "GET" });
      response.end();
      return;
    }

    let pathname;
    try {
      pathname = decodeURIComponent(requestUrl.pathname);
    } catch {
      response.writeHead(400);
      response.end();
      return;
    }

    const relativePath = pathname === "/" ? "index.html" : pathname.slice(1);
    const filePath = path.resolve(PUBLIC_DIR, relativePath);
    if (!filePath.startsWith(`${PUBLIC_DIR}${path.sep}`)) {
      response.writeHead(404);
      response.end();
      return;
    }

    try {
      const content = await fs.readFile(filePath);
      const contentType = MIME_TYPES[path.extname(filePath)] || "application/octet-stream";
      response.writeHead(200, { "content-type": contentType });
      response.end(content);
    } catch (error) {
      if (error.code === "ENOENT" || error.code === "EISDIR") {
        response.writeHead(404);
        response.end();
        return;
      }
      logger(`Static file request failed: ${error.message}`);
      response.writeHead(500);
      response.end();
    }
  });

  return server;
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  const server = createServer();
  server.listen(port, () => {
    console.log(`User registration demo listening at http://localhost:${port}`);
  });
}

module.exports = { createServer };
