---
tags: [api, hr]
---

# HR Endpoints

Base: `/api/v1/hr`  
Auth required: ✅ Bearer token  
Roles: `hr_mgr`, `admin`, `super_admin`, `master`

---

## Employees

| Method | Path | Description |
|--------|------|-------------|
| GET | `/hr/employees` | List (paginated + filterable) |
| POST | `/hr/employees` | Create + auto-create User account |
| GET | `/hr/employees/:id` | Employee detail |
| PUT | `/hr/employees/:id` | Update employee |
| DELETE | `/hr/employees/:id` | Soft-delete (`isActive: false`) |

**POST `/hr/employees` — key fields:**
```json
{
  "name": "Ravi Kumar",
  "phone": "9876543210",
  "email": "ravi@example.com",       // optional; auto-generated if missing
  "division": "NonIT",
  "role": "security_guard",
  "siteId": "SITE-001",
  "aadhaar": "XXXX-XXXX-1234",
  "pan": "ABCDE1234F",
  "bank": { "accountNo": "...", "ifsc": "..." }
}
```

**Response includes:**
```json
{
  "loginCredentials": {
    "email": "EMP001@ORG-001.nkaizen.local",
    "tempPassword": "Welcome@3210"
  }
}
```

---

## Attendance

| Method | Path | Description |
|--------|------|-------------|
| POST | `/hr/attendance` | Log check-in or check-out |
| GET | `/hr/attendance` | List with filters (empId, date range) |

**POST `/hr/attendance`:**
```json
{
  "empId": "EMP-001",
  "type": "checkin",           // checkin | checkout
  "method": "face_scan",       // face_scan | manual | biometric
  "timestamp": "2026-05-27T09:00:00Z",
  "siteId": "SITE-001"
}
```

---

## Leave

| Method | Path | Description |
|--------|------|-------------|
| POST | `/hr/leave` | Apply for leave |
| GET | `/hr/leave` | List leave requests |
| PUT | `/hr/leave/:id` | Approve / reject |

---

## Employee Self-Service (`/me`)

See [[../02-Modules/Employee Self-Service]] — accessible to all authenticated users.

[[API|← API]]
