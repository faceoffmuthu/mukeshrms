ALTER TABLE employees ADD COLUMN email VARCHAR(254) NULL, ADD UNIQUE KEY employee_login_email(company,email);
UPDATE employees e JOIN onboarding o ON o.company=e.company AND o.id=e.onboarding_id SET e.email=NULLIF(LOWER(TRIM(o.detail_email)),'');
