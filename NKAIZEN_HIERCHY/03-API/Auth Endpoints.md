---
tags: [api, auth]
---

# Auth Endpoints

Base: `/api/v1/auth`  
Auth required: ❌ None (these *create* the session)

---

## POST `/auth/login`

```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "admin@nkaizen.com",
  "password": "Admin@123"
}
```

**Response 200:**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ...",
    "user": {
      "id": "...",
      "email": "admin@nkaizen.com",
      "role": "super_admin",
      "orgId": "ORG-001",
      "mustChangePassword": false
    }
  }
}
```

**First-login response** (temp password):
```json
{
  "success": true,
  "data": {
    "accessToken": "...",
    "user": { "mustChangePassword": true, ... }
  }
}
```
→ Frontend redirects to `/change-password`.

---

## POST `/auth/refresh`

```http
POST /api/v1/auth/refresh
Content-Type: application/json

{ "refreshToken": "eyJ..." }
```

Returns new `accessToken`.

---

## POST `/auth/logout`

```http
POST /api/v1/auth/logout
Authorization: Bearer {token}
```

Invalidates the refresh token server-side.

---

## POST `/auth/change-password`

```http
POST /api/v1/auth/change-password
Authorization: Bearer {token}
Content-Type: application/json

{
  "currentPassword": "Welcome@1234",
  "newPassword": "MyNewPass@456"
}
```

Sets `mustChangePassword: false` on success.

---

## Dev Quick Reference

```bash
# Login as super_admin (mock data)
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@nkaizen.com","password":"Admin@123"}'

# Or skip login entirely — use mock token
curl http://localhost:3000/api/v1/hr/employees \
  -H "Authorization: Bearer mock-token"
```

[[API|← API]] | [[HOME|← Home]]
