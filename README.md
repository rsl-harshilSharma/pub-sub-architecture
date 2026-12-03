# Pub/Sub User Registration

A small, full-stack registration demo showing the **fan-out** pattern with Node.js's built-in `EventEmitter`. The User Service publishes `user.registered`; the Email and Audit services independently subscribe to it. The publisher does not call either subscriber directly.

## Requirements

- Node.js 20 or newer
- No third-party packages or message broker required

## Run locally

```sh
npm start
```

Open [http://localhost:3000](http://localhost:3000), enter a name and email address, and select **Register user**. The API responds with `201 Created`; the Email and Audit subscribers then print their work in the server terminal.

To run the tests:

```sh
npm test
```

## Architecture

1. The browser sends `POST /api/register` with a JSON name and email.
2. The User Service validates the request, publishes a `user.registered` event, and returns success without waiting for subscribers.
3. The in-memory event bus fans the event out to both subscribers asynchronously:
   - Email Service: `Sending Welcome Email to [User Name] ([Email])`
   - Audit Service: `Logging: New user signed up at [Timestamp]`

The event bus is an in-process demo, so events are not persisted across restarts.

### API example

```sh
curl -X POST http://localhost:3000/api/register \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"Alex Morgan\",\"email\":\"alex@example.com\"}"
```

Successful requests return `201` and a JSON confirmation. Invalid fields return `400`; `/api/health` provides a simple health check.

## Execution proof

Save these screenshots in `screenshots/` before the assignment commit:

- `01-registration-form.png` — the registration form after a successful submission.
- `02-event-fanout-logs.png` — the server terminal showing both subscriber messages for that registration.

The screenshots will be committed with the assignment and embedded in the pull request description.
