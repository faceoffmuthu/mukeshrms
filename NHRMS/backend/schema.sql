CREATE DATABASE IF NOT EXISTS nhrms CHARACTER SET utf8mb4;
USE nhrms;
CREATE TABLE IF NOT EXISTS workspace(company VARCHAR(20) PRIMARY KEY, revision INT UNSIGNED NOT NULL DEFAULT 0);

CREATE TABLE IF NOT EXISTS departments (
  company VARCHAR(20) NOT NULL,
  id VARCHAR(128) NOT NULL,
  seq BIGINT AUTO_INCREMENT UNIQUE,
  record_date DATE,
  recipient VARCHAR(255),
  `department` TEXT,
  `department_head` TEXT,
  `employee_count` TEXT,
  `designation_hierarchy` TEXT,
  `status` VARCHAR(64),
  PRIMARY KEY(company,id),
  FOREIGN KEY(company) REFERENCES workspace(company)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS job_openings (
  company VARCHAR(20) NOT NULL,
  id VARCHAR(128) NOT NULL,
  seq BIGINT AUTO_INCREMENT UNIQUE,
  record_date DATE,
  recipient VARCHAR(255),
  `job_title` TEXT,
  `department` TEXT,
  departments_ref VARCHAR(128),
  `location` TEXT,
  `hiring_lead` TEXT,
  `status` VARCHAR(64),
  PRIMARY KEY(company,id),
  FOREIGN KEY(company) REFERENCES workspace(company),
  FOREIGN KEY(company,departments_ref) REFERENCES departments(company,id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS candidates (
  company VARCHAR(20) NOT NULL,
  id VARCHAR(128) NOT NULL,
  seq BIGINT AUTO_INCREMENT UNIQUE,
  record_date DATE,
  recipient VARCHAR(255),
  `candidate` TEXT,
  `job_opening` TEXT,
  jobs_ref VARCHAR(128),
  `interview_date` DATE,
  interview_note VARCHAR(80),
  `recruiter` TEXT,
  `email` TEXT,
  `phone_number` TEXT,
  `years_of_experience` DECIMAL(8,2),
  `status` VARCHAR(64),
  file_name VARCHAR(512),
  mime_type VARCHAR(128),
  file_bytes LONGBLOB,
  PRIMARY KEY(company,id),
  FOREIGN KEY(company) REFERENCES workspace(company),
  FOREIGN KEY(company,jobs_ref) REFERENCES job_openings(company,id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS onboarding (
  company VARCHAR(20) NOT NULL,
  id VARCHAR(128) NOT NULL,
  seq BIGINT AUTO_INCREMENT UNIQUE,
  record_date DATE,
  recipient VARCHAR(255),
  `employee_name` TEXT,
  `department` TEXT,
  departments_ref VARCHAR(128),
  `document_verification` TEXT,
  `account_asset_setup` TEXT,
  `joining_formalities` TEXT,
  `progress_percent` DECIMAL(5,2),
  `status` VARCHAR(64),
  has_details BOOLEAN DEFAULT FALSE,
  detail_designation TEXT,
  detail_joining_date DATE,
  detail_email TEXT,
  detail_phone TEXT,
  detail_whatsapp TEXT,
  detail_dob DATE,
  detail_blood TEXT,
  detail_address TEXT,
  detail_address2 TEXT,
  detail_city TEXT,
  detail_pincode TEXT,
  detail_district TEXT,
  detail_state TEXT,
  detail_display_name TEXT,
  detail_requested BOOLEAN,
  detail_submitted BOOLEAN,
  detail_employee_number TEXT,
  detail_person_key TEXT,
  detail_education TEXT,
  detail_experience TEXT,
  detail_pan TEXT,
  detail_aadhaar TEXT,
  detail_bank TEXT,
  detail_holder TEXT,
  detail_account TEXT,
  detail_ifsc TEXT,
  detail_compensation TEXT,
  detail_status TEXT,
  detail_issued DATE,
  candidate_id VARCHAR(128),
  file_name VARCHAR(512),
  mime_type VARCHAR(128),
  file_bytes LONGBLOB,
  PRIMARY KEY(company,id),
  FOREIGN KEY(company) REFERENCES workspace(company),
  FOREIGN KEY(company,departments_ref) REFERENCES departments(company,id),
  FOREIGN KEY(company,candidate_id) REFERENCES candidates(company,id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS employees (
  company VARCHAR(20) NOT NULL,
  id VARCHAR(128) NOT NULL,
  seq BIGINT AUTO_INCREMENT UNIQUE,
  record_date DATE,
  recipient VARCHAR(255),
  `employee_id` TEXT,
  `name` TEXT,
  `department` TEXT,
  departments_ref VARCHAR(128),
  `designation` TEXT,
  `status` VARCHAR(64),
  onboarding_id VARCHAR(128),
  email VARCHAR(254),
  PRIMARY KEY(company,id),
  FOREIGN KEY(company) REFERENCES workspace(company),
  FOREIGN KEY(company,departments_ref) REFERENCES departments(company,id),
  FOREIGN KEY(company,onboarding_id) REFERENCES onboarding(company,id),
  UNIQUE(company,employee_id(100)),
  UNIQUE(company,onboarding_id),
  UNIQUE KEY employee_login_email(company,email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS leave_policies (
  company VARCHAR(20) NOT NULL,
  id VARCHAR(128) NOT NULL,
  seq BIGINT AUTO_INCREMENT UNIQUE,
  record_date DATE,
  recipient VARCHAR(255),
  `leave_type` TEXT,
  `annual_allowance` TEXT,
  `carry_forward` TEXT,
  `status` VARCHAR(64),
  PRIMARY KEY(company,id),
  FOREIGN KEY(company) REFERENCES workspace(company)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS projects (
  company VARCHAR(20) NOT NULL,
  id VARCHAR(128) NOT NULL,
  seq BIGINT AUTO_INCREMENT UNIQUE,
  record_date DATE,
  recipient VARCHAR(255),
  `project` TEXT,
  `client` TEXT,
  `project_manager` TEXT,
  employee_ref VARCHAR(128),
  `start_date` DATE,
  `end_date` DATE,
  `progress_percent` DECIMAL(5,2),
  `status` VARCHAR(64),
  PRIMARY KEY(company,id),
  FOREIGN KEY(company) REFERENCES workspace(company),
  FOREIGN KEY(company,employee_ref) REFERENCES employees(company,id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS attendance (
  company VARCHAR(20) NOT NULL,
  id VARCHAR(128) NOT NULL,
  seq BIGINT AUTO_INCREMENT UNIQUE,
  record_date DATE,
  recipient VARCHAR(255),
  `employee_name` TEXT,
  employee_ref VARCHAR(128),
  `work_date` DATE,
  `check_in` TIME,
  `check_out` TIME,
  `hours` TEXT,
  `status` VARCHAR(64),
  PRIMARY KEY(company,id),
  FOREIGN KEY(company) REFERENCES workspace(company),
  FOREIGN KEY(company,employee_ref) REFERENCES employees(company,id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS attendance_corrections (
  company VARCHAR(20) NOT NULL,
  id VARCHAR(128) NOT NULL,
  seq BIGINT AUTO_INCREMENT UNIQUE,
  record_date DATE,
  recipient VARCHAR(255),
  `employee_name` TEXT,
  employee_ref VARCHAR(128),
  `work_date` DATE,
  `requested_change` TEXT,
  `reason` TEXT,
  `status` VARCHAR(64),
  PRIMARY KEY(company,id),
  FOREIGN KEY(company) REFERENCES workspace(company),
  FOREIGN KEY(company,employee_ref) REFERENCES employees(company,id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS remote_requests (
  company VARCHAR(20) NOT NULL,
  id VARCHAR(128) NOT NULL,
  seq BIGINT AUTO_INCREMENT UNIQUE,
  record_date DATE,
  recipient VARCHAR(255),
  `employee_name` TEXT,
  employee_ref VARCHAR(128),
  `work_date` DATE,
  `reason` TEXT,
  `status` VARCHAR(64),
  PRIMARY KEY(company,id),
  FOREIGN KEY(company) REFERENCES workspace(company),
  FOREIGN KEY(company,employee_ref) REFERENCES employees(company,id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS leave_requests (
  company VARCHAR(20) NOT NULL,
  id VARCHAR(128) NOT NULL,
  seq BIGINT AUTO_INCREMENT UNIQUE,
  record_date DATE,
  recipient VARCHAR(255),
  `employee_name` TEXT,
  employee_ref VARCHAR(128),
  `leave_type` TEXT,
  policies_ref VARCHAR(128),
  `start_date` DATE,
  `end_date` DATE,
  `reason` TEXT,
  `status` VARCHAR(64),
  PRIMARY KEY(company,id),
  FOREIGN KEY(company) REFERENCES workspace(company),
  FOREIGN KEY(company,employee_ref) REFERENCES employees(company,id),
  FOREIGN KEY(company,policies_ref) REFERENCES leave_policies(company,id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS shifts (
  company VARCHAR(20) NOT NULL,
  id VARCHAR(128) NOT NULL,
  seq BIGINT AUTO_INCREMENT UNIQUE,
  record_date DATE,
  recipient VARCHAR(255),
  `shift` TEXT,
  `start_time` TIME,
  `end_time` TIME,
  `team` TEXT,
  `status` VARCHAR(64),
  PRIMARY KEY(company,id),
  FOREIGN KEY(company) REFERENCES workspace(company)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS holidays (
  company VARCHAR(20) NOT NULL,
  id VARCHAR(128) NOT NULL,
  seq BIGINT AUTO_INCREMENT UNIQUE,
  record_date DATE,
  recipient VARCHAR(255),
  `holiday` TEXT,
  `work_date` DATE,
  `location` TEXT,
  `type` TEXT,
  `status` VARCHAR(64),
  PRIMARY KEY(company,id),
  FOREIGN KEY(company) REFERENCES workspace(company)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS payroll (
  company VARCHAR(20) NOT NULL,
  id VARCHAR(128) NOT NULL,
  seq BIGINT AUTO_INCREMENT UNIQUE,
  record_date DATE,
  recipient VARCHAR(255),
  `employee_name` TEXT,
  employee_ref VARCHAR(128),
  `period` TEXT,
  `basic` DECIMAL(16,2),
  `allowances` DECIMAL(16,2),
  `pf` DECIMAL(16,2),
  `esi` DECIMAL(16,2),
  `professional_tax` DECIMAL(16,2),
  `income_tax` DECIMAL(16,2),
  `gross` DECIMAL(16,2),
  `net_pay` DECIMAL(16,2),
  `status` VARCHAR(64),
  PRIMARY KEY(company,id),
  FOREIGN KEY(company) REFERENCES workspace(company),
  FOREIGN KEY(company,employee_ref) REFERENCES employees(company,id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS project_allocations (
  company VARCHAR(20) NOT NULL,
  id VARCHAR(128) NOT NULL,
  seq BIGINT AUTO_INCREMENT UNIQUE,
  record_date DATE,
  recipient VARCHAR(255),
  `project` TEXT,
  projects_ref VARCHAR(128),
  `employee_name` TEXT,
  employee_ref VARCHAR(128),
  `project_role` TEXT,
  `allocation_percent` DECIMAL(5,2),
  `status` VARCHAR(64),
  PRIMARY KEY(company,id),
  FOREIGN KEY(company) REFERENCES workspace(company),
  FOREIGN KEY(company,projects_ref) REFERENCES projects(company,id),
  FOREIGN KEY(company,employee_ref) REFERENCES employees(company,id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS timesheets (
  company VARCHAR(20) NOT NULL,
  id VARCHAR(128) NOT NULL,
  seq BIGINT AUTO_INCREMENT UNIQUE,
  record_date DATE,
  recipient VARCHAR(255),
  `employee_name` TEXT,
  employee_ref VARCHAR(128),
  `project` TEXT,
  projects_ref VARCHAR(128),
  `work_date` DATE,
  `task` TEXT,
  `billable_hours` DECIMAL(8,2),
  `non_billable_hours` DECIMAL(8,2),
  `status` VARCHAR(64),
  PRIMARY KEY(company,id),
  FOREIGN KEY(company) REFERENCES workspace(company),
  FOREIGN KEY(company,employee_ref) REFERENCES employees(company,id),
  FOREIGN KEY(company,projects_ref) REFERENCES projects(company,id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS performance (
  company VARCHAR(20) NOT NULL,
  id VARCHAR(128) NOT NULL,
  seq BIGINT AUTO_INCREMENT UNIQUE,
  record_date DATE,
  recipient VARCHAR(255),
  `employee_name` TEXT,
  employee_ref VARCHAR(128),
  `review_cycle` TEXT,
  `key_goal` TEXT,
  `technical_rating` TEXT,
  `self_assessment` TEXT,
  `manager_feedback` TEXT,
  `promotion` TEXT,
  `status` VARCHAR(64),
  PRIMARY KEY(company,id),
  FOREIGN KEY(company) REFERENCES workspace(company),
  FOREIGN KEY(company,employee_ref) REFERENCES employees(company,id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS training (
  company VARCHAR(20) NOT NULL,
  id VARCHAR(128) NOT NULL,
  seq BIGINT AUTO_INCREMENT UNIQUE,
  record_date DATE,
  recipient VARCHAR(255),
  `employee_name` TEXT,
  employee_ref VARCHAR(128),
  `program_or_skill` TEXT,
  `proficiency` TEXT,
  `certification` TEXT,
  `progress_percent` DECIMAL(5,2),
  `status` VARCHAR(64),
  PRIMARY KEY(company,id),
  FOREIGN KEY(company) REFERENCES workspace(company),
  FOREIGN KEY(company,employee_ref) REFERENCES employees(company,id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS assets (
  company VARCHAR(20) NOT NULL,
  id VARCHAR(128) NOT NULL,
  seq BIGINT AUTO_INCREMENT UNIQUE,
  record_date DATE,
  recipient VARCHAR(255),
  `asset_id` TEXT,
  `equipment` TEXT,
  `assigned_employee` TEXT,
  employee_ref VARCHAR(128),
  `issue_date` DATE,
  `return_date` DATE,
  `asset_condition` TEXT,
  `status` VARCHAR(64),
  PRIMARY KEY(company,id),
  FOREIGN KEY(company) REFERENCES workspace(company),
  FOREIGN KEY(company,employee_ref) REFERENCES employees(company,id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS documents (
  company VARCHAR(20) NOT NULL,
  id VARCHAR(128) NOT NULL,
  seq BIGINT AUTO_INCREMENT UNIQUE,
  record_date DATE,
  recipient VARCHAR(255),
  `document` TEXT,
  `category` TEXT,
  `employee_name` TEXT,
  employee_ref VARCHAR(128),
  `access_level` TEXT,
  `status` VARCHAR(64),
  file_name VARCHAR(512),
  mime_type VARCHAR(128),
  file_bytes LONGBLOB,
  PRIMARY KEY(company,id),
  FOREIGN KEY(company) REFERENCES workspace(company),
  FOREIGN KEY(company,employee_ref) REFERENCES employees(company,id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS offboarding (
  company VARCHAR(20) NOT NULL,
  id VARCHAR(128) NOT NULL,
  seq BIGINT AUTO_INCREMENT UNIQUE,
  record_date DATE,
  recipient VARCHAR(255),
  `employee_name` TEXT,
  employee_ref VARCHAR(128),
  `reason` TEXT,
  `notice_period` TEXT,
  `knowledge_transfer` TEXT,
  `asset_return` TEXT,
  `settlement` TEXT,
  `status` VARCHAR(64),
  PRIMARY KEY(company,id),
  FOREIGN KEY(company) REFERENCES workspace(company),
  FOREIGN KEY(company,employee_ref) REFERENCES employees(company,id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS reports (
  company VARCHAR(20) NOT NULL,
  id VARCHAR(128) NOT NULL,
  seq BIGINT AUTO_INCREMENT UNIQUE,
  record_date DATE,
  recipient VARCHAR(255),
  `report` TEXT,
  `category` TEXT,
  `period` TEXT,
  `owner` TEXT,
  `status` VARCHAR(64),
  PRIMARY KEY(company,id),
  FOREIGN KEY(company) REFERENCES workspace(company)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS accounts (
  company VARCHAR(20) NOT NULL,
  id VARCHAR(128) NOT NULL,
  seq BIGINT AUTO_INCREMENT UNIQUE,
  record_date DATE,
  recipient VARCHAR(255),
  `name` TEXT,
  `email` TEXT,
  `permissions` TEXT,
  `status` VARCHAR(64),
  PRIMARY KEY(company,id),
  FOREIGN KEY(company) REFERENCES workspace(company)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS settings (
  company VARCHAR(20) NOT NULL,
  id VARCHAR(128) NOT NULL,
  seq BIGINT AUTO_INCREMENT UNIQUE,
  record_date DATE,
  recipient VARCHAR(255),
  `company_name` TEXT,
  `company_code` TEXT,
  `address` TEXT,
  `subscription` TEXT,
  `hr_administrators` TEXT,
  `employee_count` TEXT,
  `status` VARCHAR(64),
  `gst_number` TEXT,
  `pan` TEXT,
  `cin` TEXT,
  `company_type` TEXT,
  `industry` TEXT,
  `incorporation_date` TEXT,
  `official_email` TEXT,
  `phone_number` TEXT,
  `website` TEXT,
  `city` TEXT,
  `district` TEXT,
  `state` TEXT,
  `pincode` TEXT,
  `country` TEXT,
  file_name VARCHAR(512),
  mime_type VARCHAR(128),
  file_bytes LONGBLOB,
  signature_name VARCHAR(512),
  signature_type VARCHAR(128),
  signature_bytes MEDIUMBLOB,
  seal_name VARCHAR(512),
  seal_type VARCHAR(128),
  seal_bytes MEDIUMBLOB,
  PRIMARY KEY(company,id),
  FOREIGN KEY(company) REFERENCES workspace(company)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS preferences (
  company VARCHAR(20) NOT NULL,
  id VARCHAR(128) NOT NULL,
  seq BIGINT AUTO_INCREMENT UNIQUE,
  record_date DATE,
  recipient VARCHAR(255),
  `notification_preference` TEXT,
  `time_zone` TEXT,
  `date_format` TEXT,
  `status` VARCHAR(64),
  PRIMARY KEY(company,id),
  FOREIGN KEY(company) REFERENCES workspace(company)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS employee_profiles (
  company VARCHAR(20) NOT NULL,
  id VARCHAR(128) NOT NULL,
  seq BIGINT AUTO_INCREMENT UNIQUE,
  record_date DATE,
  recipient VARCHAR(255),
  `employee_id` TEXT,
  `name` TEXT,
  `department` TEXT,
  departments_ref VARCHAR(128),
  `designation` TEXT,
  `status` VARCHAR(64),
  PRIMARY KEY(company,id),
  FOREIGN KEY(company) REFERENCES workspace(company),
  FOREIGN KEY(company,departments_ref) REFERENCES departments(company,id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notices (
  company VARCHAR(20) NOT NULL,
  id VARCHAR(128) NOT NULL,
  seq BIGINT AUTO_INCREMENT UNIQUE,
  record_date DATE,
  recipient VARCHAR(255),
  `notification` TEXT,
  `category` TEXT,
  `posted_at` TEXT,
  `status` VARCHAR(64),
  PRIMARY KEY(company,id),
  FOREIGN KEY(company) REFERENCES workspace(company)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS support (
  company VARCHAR(20) NOT NULL,
  id VARCHAR(128) NOT NULL,
  seq BIGINT AUTO_INCREMENT UNIQUE,
  record_date DATE,
  recipient VARCHAR(255),
  `employee_name` TEXT,
  employee_ref VARCHAR(128),
  `subject` TEXT,
  `category` TEXT,
  `details` TEXT,
  `status` VARCHAR(64),
  PRIMARY KEY(company,id),
  FOREIGN KEY(company) REFERENCES workspace(company),
  FOREIGN KEY(company,employee_ref) REFERENCES employees(company,id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_profiles (
  company VARCHAR(20) NOT NULL,
  id VARCHAR(128) NOT NULL,
  seq BIGINT AUTO_INCREMENT UNIQUE,
  record_date DATE,
  recipient VARCHAR(255),
  `name` TEXT,
  `department` TEXT,
  departments_ref VARCHAR(128),
  `verification` TEXT,
  `setup` TEXT,
  `formalities` TEXT,
  `progress_percent` DECIMAL(5,2),
  `status` VARCHAR(64),
  has_details BOOLEAN DEFAULT FALSE,
  detail_designation TEXT,
  detail_joining_date DATE,
  detail_email TEXT,
  detail_phone TEXT,
  detail_whatsapp TEXT,
  detail_dob DATE,
  detail_blood TEXT,
  detail_address TEXT,
  detail_address2 TEXT,
  detail_city TEXT,
  detail_pincode TEXT,
  detail_district TEXT,
  detail_state TEXT,
  detail_display_name TEXT,
  detail_requested BOOLEAN,
  detail_submitted BOOLEAN,
  detail_employee_number TEXT,
  detail_person_key TEXT,
  detail_education TEXT,
  detail_experience TEXT,
  detail_pan TEXT,
  detail_aadhaar TEXT,
  detail_bank TEXT,
  detail_holder TEXT,
  detail_account TEXT,
  detail_ifsc TEXT,
  detail_compensation TEXT,
  detail_status TEXT,
  detail_issued DATE,
  candidate_id VARCHAR(128),
  file_name VARCHAR(512),
  mime_type VARCHAR(128),
  file_bytes LONGBLOB,
  PRIMARY KEY(company,id),
  FOREIGN KEY(company) REFERENCES workspace(company),
  FOREIGN KEY(company,departments_ref) REFERENCES departments(company,id),
  FOREIGN KEY(company,candidate_id) REFERENCES candidates(company,id)
) ENGINE=InnoDB;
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
