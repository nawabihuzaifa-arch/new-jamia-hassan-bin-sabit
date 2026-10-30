# JAMIYA HASSAN BIN SABIT (جامعہ حسّان بن ثابتؓ)
## INSTITUTIONAL CYBERSECURITY, PERMISSIONS & DATA BACKUP PLAN
**Document Version:** 1.0.0-PROD-SEC  
**Security Standard:** Zero-Trust Enterprise Architecture • Shariah Data Integrity  
**Target Infrastructure:** Supabase PostgreSQL 15+ • Cloudflare Edge • Vercel  

---

## 1. THREAT MODELING & CORE SECURITY PRINCIPLES

The digital ecosystem of **JAMIYA HASSAN BIN SABIT** stores sensitive student academic records, confidential parent contact details, financial transaction ledgers, and sacred religious funds (Zakat and Imdad). A defense-in-depth security model is enforced across all tiers:

```
                            DEFENSE-IN-DEPTH TIERS
┌─────────────────────────────────────────────────────────────────────────────┐
│ TIER 1: PERIMETER SECURITY (Cloudflare Edge & CDN)                          │
│ DDoS Protection • WAF Rules • HTTPS TLS 1.3 • Strict CSP & HSTS Headers    │
├─────────────────────────────────────────────────────────────────────────────┤
│ TIER 2: APPLICATION RUNTIME SECURITY (React + Vite PWA)                     │
│ No Hardcoded Secrets • Input Sanitization • Memory-Only Auth JWT Storage   │
├─────────────────────────────────────────────────────────────────────────────┤
│ TIER 3: EDGE COMPUTING & BACKEND (Supabase Edge Functions)                  │
│ Serverless Webhook Verification • Private API Keys • Rate Limiting          │
├─────────────────────────────────────────────────────────────────────────────┤
│ TIER 4: DATABASE ENGINE SECURITY (Supabase PostgreSQL 15+)                  │
│ Row Level Security (RLS) on ALL Tables • Role-Based Access • Tamper Logs    │
├─────────────────────────────────────────────────────────────────────────────┤
│ TIER 5: DATA PERSISTENCE & DISASTER RECOVERY (Encrypted Vaults)             │
│ Daily Automated Snapshots • Point-in-Time Recovery (PITR) • Geo-Replication │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. ROW LEVEL SECURITY (RLS) ARCHITECTURAL MANDATE

### Fundamental Rule:
**Under no circumstances shall any database table be exposed without active Row Level Security (`ENABLE ROW LEVEL SECURITY`).** Client applications interacting via PostgREST cannot read, insert, update, or delete any record without passing an explicit database security policy evaluated in PostgreSQL kernel space.

### Role Boundary Isolation:
1. **President / Super Admin:**
   - Evaluated via `public.is_president()`.
   - Granted administrative capabilities across all schemas.
2. **Nazim-e-Taleemaat Restriction:**
   - Evaluated via `public.get_auth_role() = 'nazim_taleemaat'`.
   - Permitted `SELECT` on `attendance_records` and `teacher_attendance_records`.
   - Permitted `INSERT` on `books` (uploaded by self).
   - Zero access (`DENY ALL`) to user profiles, financial ledgers, result publications, courses, or system settings.
3. **Campus vs. Online Teachers:**
   - Campus Teachers: Restricted to physical classes where `teacher_assignments.class_id = class_id` and `is_online = FALSE`.
   - Online Teachers: Restricted to virtual classes where `is_online = TRUE`. Cannot view or modify physical room allocations or offline rosters.
4. **Parent-Ward Family Isolation:**
   - Enforced by `public.is_linked_parent(student_id)`.
   - Prevents any parent from querying or viewing another family's student attendance, grades, or personal contact numbers.
5. **Beneficiary Anonymity & Sacred Fund Isolation:**
   - Tables `zakat_beneficiaries` and `zakat_distributions` are locked to all non-President roles. Accountants cannot view or query individual Zakat recipient names or identity documentation.

---

## 3. IDENTITY, AUTHENTICATION & SESSION MANAGEMENT

1. **Authentication Token Lifecycle:**
   - Standard Supabase Auth JWT with short expiration (1 hour) and secure HTTP-safe refresh token rotation.
   - User sessions automatically terminate upon account suspension (`is_active = FALSE` in `profiles`).
2. **Credential Storage:**
   - Cryptographic password hashing using `bcrypt` (work factor 12) managed securely by Supabase Auth engine.
3. **Prohibition of Service-Role Keys in Frontend:**
   - Frontend bundles compile with only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
   - The high-privilege `SUPABASE_SERVICE_ROLE_KEY` is reserved strictly for private serverless Edge Functions (`supabase/functions/`) and is never committed to Git or exposed to client browsers.

---

## 4. FINANCIAL & RELIGIOUS LEDGER INTEGRITY

### Non-Commingling of Sacred Funds:
Islamic jurisprudence requires that Zakat and Imdad funds never mix with general institutional tuition fees. The system guarantees this through distinct relational schemas:
1. **Physical Ledger Separation:** Three separate database tables (`fee_transactions`, `zakat_donations`, `imdad_donations`).
2. **Dedicated Bank & QR Credentials:** The `qr_codes` table maps separate banking accounts and UPI IDs to `general_fees`, `zakat`, and `imdad`.
3. **Transaction Reconciliation Rule:**
   - Neither a QR code scan nor an uploaded transaction screenshot constitutes automatic proof of successful payment.
   - All transactions remain in `pending_verification` status until:
     - Verified via automated bank/gateway webhook callback (Razorpay/Stripe), or
     - Reconciled by the President or authorized Accountant against institutional bank statements.

---

## 5. PRIVACY SHIELD FOR PUBLIC RESULTS & CAMPUS LED KIOSK

### 10-Day Ephemeral Public Result Policy:
1. Public endpoints query the database view `public.active_public_results`, which enforces:
   ```sql
   WHERE rp.is_publicly_visible = TRUE AND NOW() <= rp.public_expires_at
   ```
2. The column `public_expires_at` is generated automatically as `published_at + INTERVAL '10 days'`.
3. A scheduled cron trigger executes every hour to transition expired publications to `is_publicly_visible = FALSE`.
4. **Redacted Public Display:**
   - On the Public Website and Campus TV/LED Display, results display only the Student's Full Name, Roll Number, Class, Total Marks, and Grade.
   - Home addresses, parent mobile numbers, B-Form/National IDs, and financial fee statuses are stripped from all public projections.

---

## 6. WHATSAPP BUSINESS API CREDENTIAL PROTECTION

- **Zero Client-Side Dispatches:** The frontend never connects directly to Meta's Graph API.
- All messaging triggers route through the serverless Edge Function:
  `POST /functions/v1/send-whatsapp-attendance`
- **Function Authentication:** Validates caller's Supabase JWT to verify that the requesting user is the assigned class teacher for that student.
- **Idempotency Defense:** An SHA-256 hash of `(student_id + attendance_date + session_type)` serves as the `idempotency_key`, preventing duplicate dispatches in cases of double-tapping or network retries.

---

## 7. AUDIT TRAIL & TAMPER-EVIDENT LOGGING

Any modification to critical institutional records generates an immutable record in `public.audit_logs`:

```sql
CREATE OR REPLACE FUNCTION public.log_institutional_mutation()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.audit_logs (
        actor_id,
        action_type,
        entity_name,
        entity_id,
        old_state,
        new_state,
        created_at
    ) VALUES (
        auth.uid(),
        TG_OP,
        TG_TABLE_NAME,
        COALESCE(NEW.id, OLD.id)::TEXT,
        CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN to_jsonb(OLD) ELSE NULL END,
        CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) ELSE NULL END,
        NOW()
    );
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

**Audited Tables:**
- `profiles` (User role or status changes)
- `courses` & `levels` (Curricular modifications)
- `examination_marks` (Grade entries and revisions)
- `fee_transactions` (Payment registrations)
- `zakat_distributions` (Charity disbursements)
- `advertisements` (Approval status transitions)

---

## 8. BACKUP, PERSISTENCE & DISASTER RECOVERY PLAN

### 1. Database Persistence & Automated Snapshots
- **Cloud Infrastructure:** Hosted on Supabase AWS Enterprise tier with multi-AZ failover.
- **Daily Automated Backups:** PostgreSQL cluster snapshot executed daily at 02:00 AM UTC with a 30-day rolling retention window.
- **Point-in-Time Recovery (PITR):** Continuous Write-Ahead Log (WAL) archiving allows restoring the institutional database to any specific second within the last 7 days.

### 2. File Storage Replication
- Storage buckets (`book-pdfs`, `advertisements`, `gallery-media`, `financial-receipts`) are backed by encrypted S3 storage with cross-region replication.
- Soft-delete policies ensure that deleted books or advertisements can be recovered within 60 days.

### 3. Emergency Disaster Recovery (DR) Runbook:
| Incident Severity | Recovery Procedure | Target RPO | Target RTO |
| :--- | :--- | :--- | :--- |
| **Accidental Data Deletion** (e.g., student marks deleted) | Point-in-Time Recovery (PITR) to timestamp preceding the incident. | < 5 Minutes | < 30 Minutes |
| **Regional Cloud Outage** | Failover DNS routing to standby read-replica in alternate availability zone. | < 1 Minute | < 15 Minutes |
| **Compromised User Credential** | President invokes one-click session revocation (`auth.admin.signOut()`) and forces password reset. | 0 Minutes | Immediate |

