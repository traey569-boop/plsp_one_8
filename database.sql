
CREATE TABLE IF NOT EXISTS students (
    student_id VARCHAR(20) PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    course VARCHAR(150) NOT NULL,
    year_level VARCHAR(20) NOT NULL,
    section VARCHAR(10) DEFAULT 'A',
    password_hash TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'Active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
