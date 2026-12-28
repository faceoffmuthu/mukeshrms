CREATE TABLE IF NOT EXISTS attendance_passkeys (
 company VARCHAR(20) NOT NULL,
 employee_id VARCHAR(128) NOT NULL,
 credential_id VARBINARY(1400) NOT NULL UNIQUE,
 public_key BLOB NOT NULL,
 sign_count BIGINT UNSIGNED NOT NULL,
 PRIMARY KEY(company,employee_id),
 FOREIGN KEY(company,employee_id) REFERENCES employees(company,id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS attendance_verification (
 company VARCHAR(20) NOT NULL,
 attendance_id VARCHAR(128) NOT NULL,
 method ENUM('camera','passkey') NOT NULL,
 verified_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 photo MEDIUMBLOB,
 PRIMARY KEY(company,attendance_id),
 FOREIGN KEY(company,attendance_id) REFERENCES attendance(company,id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS attendance_reference (
 company VARCHAR(20) NOT NULL,
 onboarding_id VARCHAR(128) NOT NULL,
 photo MEDIUMBLOB NOT NULL,
 PRIMARY KEY(company,onboarding_id),
 FOREIGN KEY(company,onboarding_id) REFERENCES onboarding(company,id)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS login_passkeys (
 company VARCHAR(20) NOT NULL,
 account_id VARCHAR(180) NOT NULL,
 credential_id VARBINARY(1400) NOT NULL UNIQUE,
 public_key BLOB NOT NULL,
 sign_count BIGINT UNSIGNED NOT NULL,
 PRIMARY KEY(company,account_id),
 FOREIGN KEY(company) REFERENCES workspace(company)
) ENGINE=InnoDB;
INSERT IGNORE INTO attendance_reference(company,onboarding_id,photo)
 SELECT company,id,file_bytes FROM onboarding WHERE status='Completed' AND file_bytes IS NOT NULL;
INSERT IGNORE INTO login_passkeys(company,account_id,credential_id,public_key,sign_count)
 SELECT p.company,CONCAT('employee:',e.onboarding_id),p.credential_id,p.public_key,p.sign_count
 FROM attendance_passkeys p JOIN employees e ON e.company=p.company AND e.id=p.employee_id WHERE e.onboarding_id IS NOT NULL;
