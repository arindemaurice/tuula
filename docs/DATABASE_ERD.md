# Tuula Entity-Relationship Diagram (ERD)

**Canonical Schema:** `docs/DATABASE_DESIGN.md`  
**Primary Keys:** UUIDv4 (`UUIDField`) across all domain tables  
**Monetary Fields:** `BigIntegerField` (whole UGX) + explicit `currency` ISO code (`UGX`)  
**Timestamps:** UTC `created_at` / `updated_at`

```mermaid
erDiagram
  USER ||--o| USER_PROFILE : has
  USER ||--o{ CONTACT_VERIFICATION : verifies
  USER ||--o{ PLATFORM_ROLE_ASSIGNMENT : holds
  USER ||--o{ ORGANISATION_MEMBERSHIP : joins
  ORGANISATION ||--o{ ORGANISATION_MEMBERSHIP : has
  ORGANISATION_MEMBERSHIP ||--o{ MEMBERSHIP_ROLE : receives
  ORGANISATION_MEMBERSHIP ||--o{ PERMISSION_GRANT : scoped_by

  ORGANISATION ||--o{ PROPERTY : owns_or_manages
  PROPERTY ||--o{ PROPERTY_PARTY : involves
  PROPERTY ||--o{ PROPERTY_MANAGEMENT_GRANT : delegates
  PROPERTY ||--o{ UNIT : contains
  UNIT ||--o{ LISTING : advertised_via
  LISTING ||--o{ LISTING_MEDIA : displays
  LISTING ||--o{ LISTING_STATUS_EVENT : tracks
  USER ||--o{ SAVED_LISTING : saves
  LISTING ||--o{ SAVED_LISTING : saved_by

  LISTING ||--o{ ENQUIRY : receives
  ENQUIRY ||--o{ ENQUIRY_MESSAGE : contains
  LISTING ||--o{ VIEWING : schedules
  LISTING ||--o{ APPLICATION : receives
  APPLICATION ||--o{ APPLICATION_DOCUMENT : attaches

  UNIT ||--o{ TENANCY : rented_under
  APPLICATION ||--o| TENANCY : creates
  TENANCY ||--o{ TENANCY_PARTY : includes
  TENANCY ||--o{ TENANCY_OCCUPANT : houses
  TENANCY ||--o{ AGREEMENT : documented_by
  TENANCY ||--o{ INSPECTION : inspected_by
  INSPECTION ||--o{ INSPECTION_ITEM : checks

  TENANCY ||--o{ RENT_CHARGE : generates
  TENANCY ||--o{ PAYMENT_ATTEMPT : initiates
  TENANCY ||--o{ PAYMENT : receives
  PAYMENT ||--o| RECEIPT : issues
  PAYMENT ||--o{ FINANCIAL_EVENT : records
  FINANCIAL_EVENT ||--o{ FINANCIAL_ALLOCATION : allocates
  RENT_CHARGE ||--o{ FINANCIAL_ALLOCATION : settles
  TENANCY ||--o{ DEPOSIT_RECORD : holds
  PROPERTY ||--o{ EXPENSE : incurs

  PROPERTY ||--o{ MAINTENANCE_REQUEST : logs
  MAINTENANCE_REQUEST ||--o{ MAINTENANCE_ASSIGNMENT : assigns
  MAINTENANCE_REQUEST ||--o{ MAINTENANCE_UPDATE : updates
  LISTING ||--o{ LISTING_REPORT : reported_in
  LISTING_REPORT ||--o{ MODERATION_CASE : opens
  MODERATION_CASE ||--o{ MODERATION_ACTION : records
```
