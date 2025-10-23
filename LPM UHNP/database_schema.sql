-- LPM UHNP Database Schema with Security Features
-- Created for Lembaga Penjaminan Mutu Universitas HKBP Nommensen

CREATE DATABASE IF NOT EXISTS lpm_uhnp;
USE lpm_uhnp;

-- Users table with enhanced security
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin', 'staff', 'reviewer', 'public') DEFAULT 'public',
    is_active BOOLEAN DEFAULT TRUE,
    failed_login_attempts INT DEFAULT 0,
    last_login DATETIME,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_username (username),
    INDEX idx_email (email),
    INDEX idx_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Organization structure
CREATE TABLE organization_structure (
    id INT PRIMARY KEY AUTO_INCREMENT,
    position_title VARCHAR(100) NOT NULL,
    division ENUM('dewan_pengarah', 'direktur_eksekutif', 'divisi_akreditasi', 'divisi_pemantauan', 'divisi_pengembangan') NOT NULL,
    parent_id INT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100),
    phone VARCHAR(20),
    description TEXT,
    responsibilities TEXT,
    display_order INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (parent_id) REFERENCES organization_structure(id) ON DELETE SET NULL,
    INDEX idx_division (division),
    INDEX idx_parent (parent_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Accreditation applications
CREATE TABLE accreditation_applications (
    id INT PRIMARY KEY AUTO_INCREMENT,
    application_code VARCHAR(50) UNIQUE NOT NULL,
    applicant_name VARCHAR(100) NOT NULL,
    applicant_email VARCHAR(100) NOT NULL,
    program_name VARCHAR(200) NOT NULL,
    application_type ENUM('prodi_baru', 'perpanjangan', 'peringkat') NOT NULL,
    status ENUM('draft', 'submitted', 'review', 'visitasi', 'approved', 'rejected', 'appeal') DEFAULT 'draft',
    submission_date DATETIME,
    review_start_date DATETIME,
    visitasi_date DATETIME,
    decision_date DATETIME,
    reviewer_id INT,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (reviewer_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_status (status),
    INDEX idx_application_type (application_type),
    INDEX idx_submission_date (submission_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Documents table with encryption support
CREATE TABLE documents (
    id INT PRIMARY KEY AUTO_INCREMENT,
    application_id INT,
    document_type VARCHAR(50) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size INT,
    mime_type VARCHAR(100),
    checksum VARCHAR(64) NOT NULL, -- SHA256 hash for integrity
    encryption_key VARCHAR(255), -- For encrypted files
    uploaded_by INT,
    is_verified BOOLEAN DEFAULT FALSE,
    verification_date DATETIME,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (application_id) REFERENCES accreditation_applications(id) ON DELETE CASCADE,
    FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_application_id (application_id),
    INDEX idx_document_type (document_type),
    INDEX idx_uploaded_by (uploaded_by)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Quality monitoring data
CREATE TABLE quality_metrics (
    id INT PRIMARY KEY AUTO_INCREMENT,
    metric_name VARCHAR(100) NOT NULL,
    category ENUM('akademik', 'kepuasan_mahasiswa', 'tenaga_edukatif', 'fasilitas', 'kurikulum') NOT NULL,
    value DECIMAL(5,2) NOT NULL,
    target_value DECIMAL(5,2),
    measurement_date DATE NOT NULL,
    period_year YEAR NOT NULL,
    period_semester ENUM('ganjil', 'genap') NOT NULL,
    notes TEXT,
    data_source VARCHAR(100),
    is_published BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_category (category),
    INDEX idx_measurement_date (measurement_date),
    INDEX idx_period (period_year, period_semester)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- News and announcements
CREATE TABLE news (
    id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(200) NOT NULL,
    slug VARCHAR(200) UNIQUE NOT NULL,
    content TEXT NOT NULL,
    excerpt TEXT,
    featured_image VARCHAR(500),
    category ENUM('berita', 'pengumuman', 'agenda', 'artikel') DEFAULT 'berita',
    author_id INT,
    view_count INT DEFAULT 0,
    is_published BOOLEAN DEFAULT FALSE,
    published_at DATETIME,
    meta_keywords VARCHAR(500),
    meta_description VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_category (category),
    INDEX idx_published (is_published),
    INDEX idx_published_at (published_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Complaints and feedback system
CREATE TABLE complaints (
    id INT PRIMARY KEY AUTO_INCREMENT,
    ticket_number VARCHAR(50) UNIQUE NOT NULL,
    reporter_type ENUM('mahasiswa', 'dosen', 'staff', 'masyarakat', 'anonim') NOT NULL,
    reporter_name VARCHAR(100),
    reporter_email VARCHAR(100),
    reporter_phone VARCHAR(20),
    is_anonymous BOOLEAN DEFAULT FALSE,
    category ENUM('akademik', 'administrasi', 'fasilitas', 'layanan', 'keuangan', 'lainnya') NOT NULL,
    subject VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    priority ENUM('rendah', 'sedang', 'tinggi', 'darurat') DEFAULT 'sedang',
    status ENUM('baru', 'diproses', 'ditindaklanjuti', 'selesai', 'ditolak') DEFAULT 'baru',
    assigned_to INT,
    resolution_notes TEXT,
    resolved_at DATETIME,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_status (status),
    INDEX idx_priority (priority),
    INDEX idx_category (category),
    INDEX idx_assigned_to (assigned_to)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Audit trail for security
CREATE TABLE audit_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id INT,
    old_values JSON,
    new_values JSON,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_user_id (user_id),
    INDEX idx_entity (entity_type, entity_id),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- System settings
CREATE TABLE settings (
    id INT PRIMARY KEY AUTO_INCREMENT,
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT,
    description TEXT,
    is_system BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_setting_key (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert default data
INSERT INTO settings (setting_key, setting_value, description, is_system) VALUES
('site_name', 'LPM UHNP', 'Nama situs website', TRUE),
('site_description', 'Lembaga Penjaminan Mutu Universitas HKBP Nommensen Pematangsiantar', 'Deskripsi situs', TRUE),
('maintenance_mode', '0', 'Mode pemeliharaan', TRUE),
('max_login_attempts', '5', 'Maksimal percobaan login', TRUE),
('session_timeout', '3600', 'Waktu timeout sesi (detik)', TRUE),
('upload_max_size', '10485760', 'Ukuran maksimal upload (bytes)', FALSE),
('allowed_file_types', 'pdf,doc,docx,xls,xlsx,jpg,jpeg,png', 'Tipe file yang diizinkan', FALSE);

-- Insert default admin user (password will be hashed in application)
INSERT INTO users (username, email, password_hash, role, is_active) VALUES
('admin', 'admin@lpm.uhnp.ac.id', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/J9eHCOOLK', 'admin', TRUE);

-- Insert organization structure
INSERT INTO organization_structure (position_title, division, name, email, description, responsibilities, display_order) VALUES
('Ketua Dewan Pengarah', 'dewan_pengarah', 'Prof. Dr. John Doe', 'ketua.dewan@uhnp.ac.id', 'Ketua Dewan Pengarah LPM', 'Menetapkan kebijakan strategis dan mengawasi kinerja lembaga', 1),
('Wakil Ketua Dewan Pengarah', 'dewan_pengarah', 'Dr. Jane Smith', 'wakil.ketua@uhnp.ac.id', 'Wakil Ketua Dewan Pengarah LPM', 'Membantu ketua dalam pelaksanaan tugas dan representasi', 2),
('Direktur Eksekutif', 'direktur_eksekutif', 'Dr. Michael Johnson', 'direktur@uhnp.ac.id', 'Direktur Eksekutif LPM', 'Mengkoordinasikan seluruh divisi dan pelaporan', 3),
('Ketua Divisi Akreditasi', 'divisi_akreditasi', 'Dr. Sarah Williams', 'akreditasi@uhnp.ac.id', 'Ketua Divisi Akreditasi', 'Mengelola proses akreditasi dan visitasi', 4),
('Ketua Divisi Pemantauan', 'divisi_pemantauan', 'Dr. Robert Brown', 'pemantauan@uhnp.ac.id', 'Ketua Divisi Pemantauan dan Evaluasi', 'Melakukan pemantauan dan evaluasi mutu', 5),
('Ketua Divisi Pengembangan', 'divisi_pengembangan', 'Dr. Lisa Davis', 'pengembangan@uhnp.ac.id', 'Ketua Divisi Pengembangan Standar', 'Mengembangkan standar mutu dan sistem', 6);

-- Create views for better performance
CREATE VIEW v_quality_summary AS
SELECT 
    category,
    period_year,
    period_semester,
    AVG(value) as avg_value,
    COUNT(*) as metric_count
FROM quality_metrics 
WHERE is_published = TRUE 
GROUP BY category, period_year, period_semester;

CREATE VIEW v_application_status AS
SELECT 
    status,
    COUNT(*) as total,
    COUNT(CASE WHEN DATE(created_at) >= DATE_SUB(CURDATE(), INTERVAL 30 DAY) THEN 1 END) as recent
FROM accreditation_applications 
GROUP BY status;

-- Create stored procedures for common operations
DELIMITER //

CREATE PROCEDURE sp_track_quality_metric(
    IN p_metric_name VARCHAR(100),
    IN p_category VARCHAR(50),
    IN p_value DECIMAL(5,2),
    IN p_target DECIMAL(5,2),
    IN p_measurement_date DATE,
    IN p_period_year YEAR,
    IN p_period_semester VARCHAR(10),
    IN p_notes TEXT,
    IN p_data_source VARCHAR(100)
)
BEGIN
    INSERT INTO quality_metrics (
        metric_name, category, value, target_value, 
        measurement_date, period_year, period_semester, 
        notes, data_source, is_published
    ) VALUES (
        p_metric_name, p_category, p_value, p_target,
        p_measurement_date, p_period_year, p_period_semester,
        p_notes, p_data_source, TRUE
    );
END//

CREATE PROCEDURE sp_create_application(
    IN p_applicant_name VARCHAR(100),
    IN p_applicant_email VARCHAR(100),
    IN p_program_name VARCHAR(200),
    IN p_application_type VARCHAR(50)
)
BEGIN
    DECLARE v_code VARCHAR(50);
    SET v_code = CONCAT('ACC', DATE_FORMAT(NOW(), '%Y%m%d'), LPAD(FLOOR(RAND() * 10000), 4, '0'));
    
    INSERT INTO accreditation_applications (
        application_code, applicant_name, applicant_email, 
        program_name, application_type, status
    ) VALUES (
        v_code, p_applicant_name, p_applicant_email,
        p_program_name, p_application_type, 'draft'
    );
    
    SELECT v_code as application_code;
END//

DELIMITER ;

-- Set up automated backup and security triggers
DELIMITER //

CREATE TRIGGER tr_user_login_attempts
    BEFORE UPDATE ON users
    FOR EACH ROW
BEGIN
    IF NEW.failed_login_attempts >= 5 THEN
        SET NEW.is_active = FALSE;
    END IF;
END//

CREATE TRIGGER tr_audit_log_insert
    AFTER INSERT ON accreditation_applications
    FOR EACH ROW
BEGIN
    INSERT INTO audit_logs (user_id, action, entity_type, entity_id, new_values, ip_address)
    VALUES (NEW.reviewer_id, 'CREATE_APPLICATION', 'accreditation_applications', NEW.id, 
            JSON_OBJECT('code', NEW.application_code, 'program', NEW.program_name), 
            'system');
END//

DELIMITER ;

-- Grant appropriate permissions (to be executed by DBA)
-- CREATE USER 'lpm_app'@'localhost' IDENTIFIED BY 'secure_password_here';
-- GRANT SELECT, INSERT, UPDATE, DELETE ON lpm_uhnp.* TO 'lpm_app'@'localhost';
-- FLUSH PRIVILEGES;