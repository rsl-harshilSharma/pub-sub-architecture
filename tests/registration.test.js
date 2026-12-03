const assert = require("node:assert/strict");
const { once } = require("node:events");
const test = require("node:test");
const { createServer } = require("../src/server");

async function startServer(logger) {
  const server = createServer({ logger });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  return { server, baseUrl: `http://127.0.0.1:${address.port}` };
}

async function stopServer(server) {
  server.close();
  await once(server, "close");
}

test("registration returns success and fans out to both subscribers", async (t) => {
  const logs = [];
  let resolveFanOut;
  const fanOutComplete = new Promise((resolve) => {
    resolveFanOut = resolve;
  });
  const { server, baseUrl } = await startServer((line) => {
    logs.push(line);
    if (logs.length === 2) resolveFanOut();
  });
  t.after(() => stopServer(server));

  const response = await fetch(`${baseUrl}/api/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: "Alex Morgan", email: "alex@example.com" }),
  });

  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), {
    message: "Registration successful.",
    event: "user.registered",
    user: { name: "Alex Morgan", email: "alex@example.com" },
  });

  await fanOutComplete;
  assert.ok(logs.includes("Sending Welcome Email to Alex Morgan (alex@example.com)"));
  assert.match(logs.find((line) => line.startsWith("Logging:")), /^Logging: New user signed up at .+Z$/);
});

test("registration rejects invalid fields without publishing", async (t) => {
  const logs = [];
  const { server, baseUrl } = await startServer((line) => logs.push(line));
  t.after(() => stopServer(server));

  const response = await fetch(`${baseUrl}/api/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name: " ", email: "not-an-email" }),
  });

  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /valid email/);
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(logs, []);
});

test("health endpoint and registration page are served", async (t) => {
  const { server, baseUrl } = await startServer(() => {});
  t.after(() => stopServer(server));

  const health = await fetch(`${baseUrl}/api/health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: "ok" });

  const page = await fetch(baseUrl);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /PUB\/SUB ARCHITECTURE/);
});
