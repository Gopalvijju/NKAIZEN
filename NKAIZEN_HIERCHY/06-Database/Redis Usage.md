---
tags: [database, redis, cache]
---

# Redis Usage

Redis is **optional** in development. The app degrades gracefully without it.

## What Redis Does

| Use Case | Details |
|----------|---------|
| **Socket.IO scaling** | `@socket.io/redis-adapter` allows multiple Node instances to share real-time events |
| **Session cache** | Stores refresh token metadata for quick invalidation on logout |
| **Rate limiting state** | Optional: rate-limiter can use Redis for shared state across instances |

## Connection

```javascript
// src/config/redis.js (if exists) or inline in app.js
import { createClient } from 'redis'
const client = createClient({ url: process.env.REDIS_URL || 'redis://localhost:6379' })
```

## Socket.IO Adapter

```javascript
import { createAdapter } from '@socket.io/redis-adapter'
const pubClient = createClient({ url: process.env.REDIS_URL })
const subClient = pubClient.duplicate()
io.adapter(createAdapter(pubClient, subClient))
```

Without this adapter, Socket.IO works fine on a **single instance**. With Redis, multiple backend instances share the same event bus (needed for horizontal scaling).

## Without Redis (Dev Default)

- Socket.IO works on single instance only
- No shared session invalidation (logout only affects current instance)
- Rate limiting is per-instance (not shared)

This is fine for local development.

[[Database|← Database]]
