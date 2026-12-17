-- =====================================================================
-- NARAYAN MULTISPECIALITY HOSPITAL - HOSPITAL MANAGEMENT SYSTEM
-- MySQL 8+ schema.  Run:  mysql -u root -p < database/hospital_management.sql
-- (The backend can also create this automatically: npm run db:setup)
-- =====================================================================
CREATE DATABASE IF NOT EXISTS hospital_management
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE hospital_management;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS bill_items, bills, prescriptions, admissions, rooms, appointments,
  doctor_availability, staff, medicines, doctors, patients, departments, sessions, users;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. users: every login account (admin / doctor / patient)
CREATE TABLE users (
  user_id       INT PRIMARY KEY AUTO_INCREMENT,
  email         VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  role          ENUM('admin','doctor','patient') NOT NULL,
  is_active     TINYINT(1) NOT NULL DEFAULT 1,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- server-side login sessions (cookie holds only a random token; DB holds its hash)
CREATE TABLE sessions (
  session_id CHAR(64) PRIMARY KEY,
  user_id    INT NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  INDEX idx_sessions_exp (expires_at)
) ENGINE=InnoDB;

-- 4. departments
CREATE TABLE departments (
  department_id   INT PRIMARY KEY AUTO_INCREMENT,
  department_name VARCHAR(100) NOT NULL UNIQUE,
  description     VARCHAR(255),
  image_key       VARCHAR(60)
) ENGINE=InnoDB;

-- 2. patients
CREATE TABLE patients (
  patient_id    INT PRIMARY KEY AUTO_INCREMENT,
  user_id       INT UNIQUE,
  patient_name  VARCHAR(120) NOT NULL,
  date_of_birth DATE,
  gender        ENUM('Male','Female','Other') NOT NULL,
  phone         VARCHAR(15) NOT NULL,
  address       VARCHAR(255),
  blood_group   VARCHAR(5),
  medical_history TEXT,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 3. doctors
CREATE TABLE doctors (
  doctor_id        INT PRIMARY KEY AUTO_INCREMENT,
  user_id          INT UNIQUE,
  doctor_name      VARCHAR(120) NOT NULL,
  specialization   VARCHAR(100) NOT NULL,
  qualification    VARCHAR(120),
  experience_years INT NOT NULL DEFAULT 0,
  department_id    INT NOT NULL,
  phone            VARCHAR(15),
  consultation_fee DECIMAL(10,2) NOT NULL DEFAULT 500,
  photo_key        VARCHAR(60),
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE SET NULL,
  FOREIGN KEY (department_id) REFERENCES departments(department_id)
) ENGINE=InnoDB;

-- 6. doctor_availability: weekly working hours (day 0 = Sunday ... 6 = Saturday)
CREATE TABLE doctor_availability (
  availability_id INT PRIMARY KEY AUTO_INCREMENT,
  doctor_id       INT NOT NULL,
  day_of_week     TINYINT NOT NULL,
  start_time      TIME NOT NULL,
  end_time        TIME NOT NULL,
  slot_minutes    INT NOT NULL DEFAULT 30,
  UNIQUE KEY uq_doc_day (doctor_id, day_of_week),
  FOREIGN KEY (doctor_id) REFERENCES doctors(doctor_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 5. appointments
CREATE TABLE appointments (
  appointment_id   INT PRIMARY KEY AUTO_INCREMENT,
  patient_id       INT NOT NULL,
  doctor_id        INT NOT NULL,
  appointment_date DATE NOT NULL,
  appointment_time TIME NOT NULL,
  reason           VARCHAR(500),
  status           ENUM('Booked','Completed','Cancelled','No-Show') NOT NULL DEFAULT 'Booked',
  -- active_slot is the doctor's slot while the booking is live and NULL once cancelled.
  -- UNIQUE(active_slot) makes double-booking impossible even under concurrent requests.
  active_slot      VARCHAR(40) GENERATED ALWAYS AS
    (IF(status IN ('Booked','Completed'), CONCAT(doctor_id,'|',appointment_date,'|',appointment_time), NULL)) STORED,
  created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_active_slot (active_slot),
  INDEX idx_appt_patient (patient_id, appointment_date),
  INDEX idx_appt_doctor (doctor_id, appointment_date),
  FOREIGN KEY (patient_id) REFERENCES patients(patient_id),
  FOREIGN KEY (doctor_id)  REFERENCES doctors(doctor_id)
) ENGINE=InnoDB;

-- 7. rooms
CREATE TABLE rooms (
  room_id        INT PRIMARY KEY AUTO_INCREMENT,
  room_number    VARCHAR(10) NOT NULL UNIQUE,
  room_type      ENUM('General Ward','Private','Semi-Private','ICU','Operation Theatre') NOT NULL,
  floor_no       INT NOT NULL DEFAULT 1,
  daily_charge   DECIMAL(10,2) NOT NULL DEFAULT 0,
  status         ENUM('Available','Occupied','Maintenance') NOT NULL DEFAULT 'Available'
) ENGINE=InnoDB;

-- 8. admissions
CREATE TABLE admissions (
  admission_id   INT PRIMARY KEY AUTO_INCREMENT,
  patient_id     INT NOT NULL,
  doctor_id      INT NOT NULL,
  room_id        INT NOT NULL,
  admit_date     DATE NOT NULL,
  discharge_date DATE,
  diagnosis      VARCHAR(255),
  status         ENUM('Admitted','Discharged') NOT NULL DEFAULT 'Admitted',
  FOREIGN KEY (patient_id) REFERENCES patients(patient_id),
  FOREIGN KEY (doctor_id)  REFERENCES doctors(doctor_id),
  FOREIGN KEY (room_id)    REFERENCES rooms(room_id)
) ENGINE=InnoDB;

-- 9. medicines
CREATE TABLE medicines (
  medicine_id   INT PRIMARY KEY AUTO_INCREMENT,
  medicine_name VARCHAR(120) NOT NULL UNIQUE,
  category      VARCHAR(60),
  manufacturer  VARCHAR(100),
  unit_price    DECIMAL(10,2) NOT NULL DEFAULT 0,
  stock_qty     INT NOT NULL DEFAULT 0,
  expiry_date   DATE
) ENGINE=InnoDB;

-- 10. staff
CREATE TABLE staff (
  staff_id   INT PRIMARY KEY AUTO_INCREMENT,
  staff_name VARCHAR(120) NOT NULL,
  role       VARCHAR(60) NOT NULL,
  department_id INT,
  phone      VARCHAR(15),
  email      VARCHAR(120) UNIQUE,
  salary     DECIMAL(10,2) DEFAULT 0,
  join_date  DATE,
  status     ENUM('Active','On Leave','Resigned') NOT NULL DEFAULT 'Active',
  FOREIGN KEY (department_id) REFERENCES departments(department_id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 11. prescriptions
CREATE TABLE prescriptions (
  prescription_id INT PRIMARY KEY AUTO_INCREMENT,
  appointment_id  INT,
  patient_id      INT NOT NULL,
  doctor_id       INT NOT NULL,
  medicine_id     INT NOT NULL,
  dosage          VARCHAR(80) NOT NULL,
  duration_days   INT NOT NULL DEFAULT 5,
  notes           VARCHAR(255),
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (appointment_id) REFERENCES appointments(appointment_id) ON DELETE SET NULL,
  FOREIGN KEY (patient_id)  REFERENCES patients(patient_id),
  FOREIGN KEY (doctor_id)   REFERENCES doctors(doctor_id),
  FOREIGN KEY (medicine_id) REFERENCES medicines(medicine_id)
) ENGINE=InnoDB;

-- 12. bills
CREATE TABLE bills (
  bill_id        INT PRIMARY KEY AUTO_INCREMENT,
  patient_id     INT NOT NULL,
  admission_id   INT,
  bill_date      DATE NOT NULL,
  total_amount   DECIMAL(12,2) NOT NULL DEFAULT 0,
  payment_status ENUM('Pending','Paid','Partial') NOT NULL DEFAULT 'Pending',
  payment_method ENUM('Cash','Card','UPI','Insurance') NOT NULL DEFAULT 'Cash',
  FOREIGN KEY (patient_id)   REFERENCES patients(patient_id),
  FOREIGN KEY (admission_id) REFERENCES admissions(admission_id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 13. bill_items
CREATE TABLE bill_items (
  item_id     INT PRIMARY KEY AUTO_INCREMENT,
  bill_id     INT NOT NULL,
  description VARCHAR(160) NOT NULL,
  quantity    INT NOT NULL DEFAULT 1,
  unit_price  DECIMAL(10,2) NOT NULL DEFAULT 0,
  line_total  DECIMAL(12,2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
  FOREIGN KEY (bill_id) REFERENCES bills(bill_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- SEED DATA (departments, rooms, medicines, staff only).
-- Admin / doctor / sample patient accounts are created by:  npm run db:seed
-- (passwords must be hashed by the backend, so they are not in this file)
-- ---------------------------------------------------------------------
INSERT INTO departments (department_name, description, image_key) VALUES
('Cardiology','Heart and vascular care','cardiology'),
('Neurology','Brain, spine and nervous system care','neurology'),
('Orthopedics','Bone, joint and sports injury care','orthopedics'),
('Pediatrics','Healthcare for infants, children and teens','pediatrics'),
('Gynecology','Women''s health and maternity services','gynecology'),
('Gastroenterology','Digestive system and liver care','gastro'),
('General Surgery','Planned and emergency surgical care','surgery'),
('Dermatology','Skin, hair and nail care','dermatology'),
('ENT','Ear, nose and throat care','ent'),
('Ophthalmology','Eye care and vision correction','ophthalmology'),
('Nephrology','Kidney care and dialysis','nephrology'),
('Critical Care','Intensive and emergency care','icu'),
('General Medicine','Fever, infections and everyday health problems','general');

INSERT INTO rooms (room_number, room_type, floor_no, daily_charge, status) VALUES
('G-101','General Ward',1,1200,'Available'),('G-102','General Ward',1,1200,'Available'),
('G-103','General Ward',1,1200,'Available'),('S-201','Semi-Private',2,2500,'Available'),
('S-202','Semi-Private',2,2500,'Available'),('P-301','Private',3,4500,'Available'),
('P-302','Private',3,4500,'Available'),('P-303','Private',3,4500,'Available'),
('ICU-1','ICU',4,9000,'Available'),('ICU-2','ICU',4,9000,'Available'),
('OT-1','Operation Theatre',2,15000,'Available');

INSERT INTO medicines (medicine_name, category, manufacturer, unit_price, stock_qty, expiry_date) VALUES
('Paracetamol 500mg','Analgesic','Cipla',2.50,800,'2028-06-30'),
('Amoxicillin 500mg','Antibiotic','Sun Pharma',9.00,400,'2028-03-31'),
('Azithromycin 500mg','Antibiotic','Zydus',22.00,300,'2028-01-31'),
('Pantoprazole 40mg','Antacid','Alkem',7.50,600,'2028-09-30'),
('Cetirizine 10mg','Antihistamine','Cipla',3.00,700,'2028-05-31'),
('Atorvastatin 20mg','Statin','Lupin',12.00,350,'2028-08-31'),
('Amlodipine 5mg','Antihypertensive','Mankind',4.50,500,'2028-07-31'),
('Metformin 500mg','Antidiabetic','USV',3.50,650,'2028-10-31'),
('Ibuprofen 400mg','Analgesic','Abbott',3.20,550,'2028-04-30'),
('ORS Sachet','Rehydration','FDC',18.00,250,'2027-12-31'),
('Salbutamol Inhaler','Bronchodilator','Cipla',130.00,90,'2028-02-28'),
('Vitamin D3 60K','Supplement','Sun Pharma',45.00,200,'2028-11-30');

INSERT INTO staff (staff_name, role, department_id, phone, email, salary, join_date, status) VALUES
('Sunita Rani','Head Nurse',12,'9814000101','sunita.rani@narayanhospital.example',42000,'2016-04-01','Active'),
('Gurpreet Kaur','Staff Nurse',1,'9814000102','gurpreet.kaur@narayanhospital.example',32000,'2019-07-15','Active'),
('Manjit Singh','Lab Technician',13,'9814000103','manjit.singh@narayanhospital.example',28000,'2018-02-10','Active'),
('Rakesh Kumar','Pharmacist',13,'9814000104','rakesh.kumar@narayanhospital.example',30000,'2017-11-20','Active'),
('Jaspreet Kaur','Receptionist',NULL,'9814000105','jaspreet.kaur@narayanhospital.example',24000,'2021-01-05','Active'),
('Balwinder Singh','Ward Boy',3,'9814000106','balwinder.singh@narayanhospital.example',18000,'2020-09-01','On Leave');
