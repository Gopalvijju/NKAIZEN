---
tags: [database, mongodb, models]
---

# MongoDB Models

All models live in `src/models/` as Mongoose schemas.

## Core Models

| Model File | Collection | Key Fields |
|------------|-----------|------------|
| `Employee.model.js` | `employees` | empCode, name, orgId, role, phone, aadhaar, pan, bank |
| `Organization.model.js` | `organizations` | orgId, name, type (IT/NonIT), branches |
| `User.model.js` | `users` | email, password (hashed), role, empId, mustChangePassword |
| `UserAudit.model.js` | `useraudits` | userId, action, timestamp, ip |
| `Lead.model.js` | `leads` | orgId, name, stage, assignedTo, value |
| `Site.model.js` | `sites` | orgId, clientId, address, headcount, type |
| `Incident.model.js` | `incidents` | siteId, reportedBy, severity, description |
| `Vehicle.model.js` | `vehicles` | orgId, regNumber, type, assignedDriver |
| `Asset.model.js` | `assets` | orgId, name, category, assignedTo, condition |
| `Attendance.model.js` | `attendances` | empId, orgId, date, checkIn, checkOut, method |

## Common Patterns

### OrgId Scoping

Every query must include `orgId` to maintain tenant isolation:
```javascript
Employee.find({ orgId: req.user.orgId, ... })
```

### Soft Delete

Most models use soft delete (not hard delete):
```javascript
// Schema field:
isActive: { type: Boolean, default: true }

// Query:
Employee.find({ orgId, isActive: true })

// "Delete":
Employee.findByIdAndUpdate(id, { isActive: false })
```

### Timestamps

All models include Mongoose timestamps:
```javascript
{ timestamps: true }  // adds createdAt, updatedAt
```

[[Database|← Database]]
