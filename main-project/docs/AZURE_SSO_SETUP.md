# Azure AD SSO & SCIM Configuration Guide
**NKAIZEN Platform — Phase 3**
Last updated: 2026-05-27

---

## Overview

NKAIZEN supports Single Sign-On (SSO) via Azure Active Directory (Microsoft Entra ID) using the OIDC protocol. Once configured, employees can log in with their corporate Microsoft account instead of a separate password. Azure AD can also automatically provision and deprovision employee accounts via SCIM 2.0.

**This guide covers:**
1. Azure App Registration (one-time setup by IT admin)
2. Enabling SSO for a tenant via the NKAIZEN API
3. Configuring SCIM automatic provisioning in Azure
4. Testing the full flow
5. Troubleshooting

**Prerequisites:**
- Azure AD tenant (Microsoft 365 or standalone Azure subscription)
- NKAIZEN admin account (`super_admin` or `admin` role)
- NKAIZEN backend deployed and accessible via HTTPS (SSO requires HTTPS in production)
- `SCIM_ENCRYPTION_KEY` set in backend `.env` (64-char hex key — see step 1.6)

---

## Part 1 — Azure App Registration

### 1.1 Create App Registration

1. Sign in to [Azure Portal](https://portal.azure.com)
2. Navigate to **Azure Active Directory → App registrations → New registration**
3. Fill in:
   - **Name:** `NKAIZEN Platform`
   - **Supported account types:** `Accounts in this organizational directory only (Single tenant)`
   - **Redirect URI:**
     - Platform: `Web`
     - URL: `https://api.yourdomain.com/api/v1/sso/callback`
     *(Replace `api.yourdomain.com` with your actual API domain)*
4. Click **Register**
5. Copy and save the **Application (client) ID** — you will need this later

### 1.2 Create Client Secret

1. In your app registration, go to **Certificates & secrets → Client secrets → New client secret**
2. Description: `NKAIZEN SSO Secret`
3. Expires: `24 months` (recommended — set a reminder to rotate)
4. Click **Add**
5. **Copy the Value immediately** — it will never be shown again
6. Save as **Client Secret**

### 1.3 Note Tenant ID

1. In the app registration, go to **Overview**
2. Copy **Directory (tenant) ID**
3. Your OIDC Issuer URL will be: `https://login.microsoftonline.com/{tenant-id}/v2.0`

### 1.4 Configure API Permissions

1. Go to **API permissions → Add a permission → Microsoft Graph → Delegated permissions**
2. Add these permissions:
   - `openid`
   - `profile`
   - `email`
   - `User.Read`
   - `GroupMember.Read.All` *(required for role mapping from Azure AD groups)*
3. Click **Add permissions**
4. Click **Grant admin consent for [Your Org]** and confirm

### 1.5 Configure Token Claims (for Group IDs in token)

1. Go to **Token configuration → Add groups claim**
2. Select **Security groups**
3. For ID token: check **Group ID**
4. Click **Save**
5. Note down the **Object IDs** of the Azure AD groups you want to map to NKAIZEN roles (e.g., HR_Managers group Object ID → maps to `hr_mgr`)

### 1.6 Generate Encryption Key (one-time, server-side)

Run this on your server or local machine:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
Add the output to your backend `.env` as:
```
SCIM_ENCRYPTION_KEY=<64-char-hex-output>
```
**This key encrypts Azure client secrets stored in MongoDB. Never change it after SSO is configured — doing so makes all stored secrets unreadable.**

---

## Part 2 — Enable SSO for a Tenant via NKAIZEN API

### 2.1 Authenticate as Admin

```bash
curl -X POST https://api.yourdomain.com/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@yourcompany.com","password":"your-password"}'
```
Save the `accessToken` from the response.

### 2.2 Save OIDC Configuration

```bash
curl -X PUT https://api.yourdomain.com/api/v1/sso/config \
  -H "Authorization: Bearer {accessToken}" \
  -H "Content-Type: application/json" \
  -d '{
    "issuerUrl": "https://login.microsoftonline.com/{tenant-id}/v2.0",
    "clientId": "{application-client-id}",
    "clientSecret": "{client-secret-value}",
    "redirectUri": "https://api.yourdomain.com/api/v1/sso/callback",
    "enabled": true,
    "scimEnabled": true,
    "roleMappings": {
      "{azure-group-object-id-for-hr}": "hr_mgr",
      "{azure-group-object-id-for-sales}": "sales_mgr",
      "{azure-group-object-id-for-finance}": "finance_mgr",
      "{azure-group-object-id-for-ops}": "ops_mgr",
      "{azure-group-object-id-for-admins}": "super_admin"
    }
  }'
```

**Response (save the scimToken):**
```json
{
  "message": "SSO configuration saved",
  "scimToken": "abc123def456..."
}
```
Save this `scimToken` — it is shown only once. You will need it for SCIM provisioning.

### 2.3 Verify SSO Config

```bash
curl https://api.yourdomain.com/api/v1/sso/config \
  -H "Authorization: Bearer {accessToken}"
```
Should return `{ "oidc": { "enabled": true, "scimEnabled": true, ... } }`

---

## Part 3 — Configure SCIM Provisioning in Azure

### 3.1 Add Provisioning to the App Registration

1. In Azure Portal, go to **Azure Active Directory → Enterprise applications**
2. Find the `NKAIZEN Platform` application (created in Part 1)
3. Go to **Provisioning → Get started**
4. Set **Provisioning Mode** to `Automatic`

### 3.2 Enter SCIM Credentials

| Field | Value |
|---|---|
| **Tenant URL** | `https://api.yourdomain.com/api/v1/scim/v2` |
| **Secret Token** | *(the scimToken from step 2.2)* |

5. Click **Test Connection** — it should succeed
6. Click **Save**

### 3.3 Configure Scope

1. Under **Settings**, set **Scope** to `Sync only assigned users and groups`
2. Under **Mappings**, keep the default User attribute mappings
3. Click **Start provisioning**

### 3.4 Assign Users/Groups

1. Go to **Users and groups → Add user/group**
2. Select the Azure AD groups whose members should have access to NKAIZEN
3. Click **Assign**

Azure AD will now automatically create/update/deactivate user accounts in NKAIZEN when users join or leave the assigned groups.

---

## Part 4 — Testing the Full Flow

### 4.1 Test SSO Login

From a browser, navigate to:
```
https://api.yourdomain.com/api/v1/sso/login?orgId=YOUR-ORG-ID
```
You should be redirected to the Microsoft login page. After login, you should land on:
```
https://app.yourdomain.com/sso-complete?token=...
```
And be redirected to the dashboard.

### 4.2 Test SCIM Provisioning

1. In Azure Portal → Enterprise application → Provisioning → **Provision on demand**
2. Enter a test user's name and click **Provision**
3. Verify the user appears in NKAIZEN: `GET /api/v1/scim/v2/Users?orgId=YOUR-ORG-ID` (with the SCIM bearer token)

### 4.3 Test Deprovisioning

1. Remove a user from the assigned group in Azure AD
2. Wait for the provisioning cycle (up to 40 minutes) or trigger manually
3. Verify the user's `isActive` is set to `false` in NKAIZEN

---

## Part 5 — Environment Variables Summary

Add these to your backend `.env` (production: store in Azure Key Vault):

```bash
# Global OIDC fallback (per-tenant config stored in DB overrides these)
OIDC_ISSUER_URL=https://login.microsoftonline.com/{tenant-id}/v2.0
OIDC_CLIENT_ID={application-client-id}
OIDC_CLIENT_SECRET={client-secret-value}
OIDC_REDIRECT_URI=https://api.yourdomain.com/api/v1/sso/callback

# AES-256-GCM key for encrypting per-tenant client secrets in MongoDB
# Generate: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
SCIM_ENCRYPTION_KEY={64-char-hex-key}

# Frontend URL for post-SSO redirect
FRONTEND_URL=https://app.yourdomain.com
```

---

## Part 6 — Azure Container Apps Deployment (CI/CD)

### 6.1 GitHub Secrets Required

Add these in GitHub → Settings → Secrets and variables → Actions:

| Secret Name | Value |
|---|---|
| `AZURE_CREDENTIALS` | Service principal JSON (see 6.2) |
| `AZURE_STATIC_WEB_APPS_API_TOKEN` | From Azure Static Web Apps → Manage deployment token |

### 6.2 Create Service Principal

```bash
az ad sp create-for-rbac \
  --name "nkaizen-github-actions" \
  --role contributor \
  --scopes /subscriptions/{subscription-id}/resourceGroups/nkaizen-prod \
  --sdk-auth
```
Copy the full JSON output and save as the `AZURE_CREDENTIALS` secret.

### 6.3 GitHub Variables Required (not secrets)

Add these in GitHub → Settings → Secrets and variables → Actions → Variables:

| Variable Name | Value |
|---|---|
| `AZURE_KEY_VAULT_URI` | `https://your-vault.vault.azure.net` |
| `API_BASE_URL` | `https://api.yourdomain.com/api/v1` |

### 6.4 Azure Container Apps Setup

```bash
# Create resource group
az group create --name nkaizen-prod --location centralindia

# Create container registry
az acr create --name nkaizenacr --resource-group nkaizen-prod --sku Basic

# Create Container Apps environment
az containerapp env create \
  --name nkaizen-env \
  --resource-group nkaizen-prod \
  --location centralindia

# Create the Container App (first deploy)
az containerapp create \
  --name nkaizen-api \
  --resource-group nkaizen-prod \
  --environment nkaizen-env \
  --image nkaizenacr.azurecr.io/nkaizen-api:latest \
  --target-port 8080 \
  --ingress external \
  --min-replicas 1 \
  --max-replicas 5
```

### 6.5 Store Secrets in Azure Container Apps

```bash
az containerapp secret set \
  --name nkaizen-api \
  --resource-group nkaizen-prod \
  --secrets \
    mongo-uri="mongodb+srv://..." \
    jwt-secret="your-32-char-min-secret" \
    jwt-refresh-secret="your-32-char-min-refresh-secret" \
    razorpay-key-id="rzp_live_..." \
    razorpay-key-secret="..." \
    razorpay-webhook-secret="..." \
    oidc-client-secret="..." \
    scim-encryption-key="your-64-char-hex" \
    redis-url="rediss://..." \
    supabase-service-key="..."
```

### 6.6 Trigger First Deployment

Go to GitHub → Actions → "Deploy to Azure" → Run workflow → Target: both

---

## Part 7 — Role Mapping Reference

| Azure AD Group | NKAIZEN Role | Access Level |
|---|---|---|
| Any unmapped group | `employee` | Self-service only (/me portal) |
| HR_Managers | `hr_mgr` | HR, attendance, payroll view |
| Sales_Team | `sales_mgr` | CRM, leads, contracts |
| Finance_Team | `finance_mgr` | Finance, billing, invoices |
| Operations_Team | `ops_mgr` | Operations, fleet, sites |
| IT_Admins | `super_admin` | Full platform access |

Role mappings use Azure AD **Group Object IDs** (not display names).
Find them: Azure Portal → Azure AD → Groups → [Group Name] → Overview → Object ID

---

## Part 8 — Rotating Secrets

**Rotate Azure Client Secret (every 24 months):**
1. Create a new client secret in Azure Portal (keep old one active)
2. Call `PUT /api/v1/sso/config` with the new `clientSecret`
3. Verify SSO login works
4. Delete the old client secret in Azure Portal

**Rotate SCIM Token:**
1. Call `PUT /api/v1/sso/config` with `{ "scimEnabled": false }` then `{ "scimEnabled": true }`
2. A new `scimToken` is generated
3. Update the Secret Token in Azure AD → Provisioning → Admin credentials

**Do NOT rotate `SCIM_ENCRYPTION_KEY`** without first decrypting and re-encrypting all stored `clientSecretEnc` values in MongoDB.

---

## Troubleshooting

| Symptom | Likely Cause | Fix |
|---|---|---|
| "SSO is not enabled for this organisation" | `oidc.enabled` is false | Call PUT /sso/config with `"enabled": true` |
| "Invalid or expired SSO state" | State TTL (5 min) expired | User took too long — retry login |
| SCIM test connection fails | Wrong token or URL | Check Tenant URL ends in `/scim/v2`, token matches `scimToken` |
| Users get `employee` role after SSO | Group Object IDs not in roleMappings | Add the group's Object ID to roleMappings |
| "openid-client not installed" | Package missing | Run `npm install openid-client` in backend |
| SSO loop (redirect back to login) | Redirect URI mismatch | Check URI in Azure app registration matches `oidc.redirectUri` exactly |
| 402 on SSO config save | Organisation not on Enterprise plan | Upgrade plan or use master token for testing |
