---
tags: [backend, middleware]
---

# Middleware Stack

Middleware is applied in mount order in `app.js`. **Order matters.**

## Stack (in order)

### 1. Helmet
```javascript
app.use(helmet())
```
Sets secure HTTP headers: CSP, HSTS, X-Frame-Options, etc.

### 2. CORS
```javascript
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }))
```
Allows Angular frontend (`localhost:4200`) in dev.

### 3. Rate Limiter
```javascript
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }))
```
100 requests per 15-minute window per IP.

### 4. Mock Data Middleware ⭐
```javascript
app.use('/api/v1', mockData)   // runs BEFORE auth, BEFORE routes
```
When MongoDB is disconnected → intercepts ALL `/api/v1` requests.  
See [[../01-Architecture/Mock Data System]] for full details.

### 5. Auth Middleware
```javascript
app.use('/api/v1', authenticate)
```
- Extracts `Authorization: Bearer {token}` header
- In dev: if token starts with `mock-`, injects mock user, skips JWT
- Otherwise: `jwt.verify(token, JWT_SECRET)` → attaches `req.user`

### 6. Route Modules
Registered per feature:
```javascript
app.use('/api/v1/hr', hrRoutes)
app.use('/api/v1/crm', crmRoutes)
app.use('/api/v1/payroll', createPayrollRouter())   // factory
// ...
```

### 7. Error Handler
```javascript
app.use(errorHandler)
```
Catches any thrown error, formats response as `{ success: false, error: "..." }`.

[[Backend|← Backend]]
