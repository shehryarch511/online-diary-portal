USE OnlineDiaryDB;
GO

-- =====================================================
-- 1. FinanceNotice Table
-- =====================================================
IF OBJECT_ID('FinanceNotice', 'U') IS NULL
BEGIN
    CREATE TABLE FinanceNotice (
        id INT IDENTITY(1,1) PRIMARY KEY,
        title NVARCHAR(200) NOT NULL,
        description NVARCHAR(MAX) NULL,
        amount NVARCHAR(50) NOT NULL,
        dueDate NVARCHAR(50) NULL,
        targetType NVARCHAR(50) NOT NULL DEFAULT 'all', -- 'single', 'class', 'all'
        targetName NVARCHAR(200) NULL,
        status NVARCHAR(50) NOT NULL DEFAULT 'Unpaid',
        date DATETIME NOT NULL DEFAULT GETDATE()
    );
    PRINT 'FinanceNotice table created.';
END
GO

-- Seed Data for FinanceNotice
IF NOT EXISTS (SELECT 1 FROM FinanceNotice)
BEGIN
    INSERT INTO FinanceNotice (title, description, amount, dueDate, targetType, targetName, status)
    VALUES 
    ('1st Quarter Tuition Fee Voucher', 'Quarterly tuition fee including computer lab charges.', '$350', 'Nov 10, 2023', 'all', 'All Students', 'Unpaid'),
    ('Science Lab Equipment Fee', 'Specialized chemistry and physics lab consumable kit.', '$50', 'Oct 30, 2023', 'class', 'Grade 10-A', 'Pending'),
    ('Annual Sports Day Polo Kit', 'Custom team shirt and track pants for Sports Week.', '$30', 'Nov 02, 2023', 'single', 'Shehrya Ali', 'Paid');
    PRINT 'FinanceNotice seed data inserted.';
END
GO

-- =====================================================
-- 2. TeacherReview Table
-- =====================================================
IF OBJECT_ID('TeacherReview', 'U') IS NULL
BEGIN
    CREATE TABLE TeacherReview (
        id INT IDENTITY(1,1) PRIMARY KEY,
        teacherName NVARCHAR(200) NOT NULL,
        parentName NVARCHAR(200) NOT NULL,
        studentName NVARCHAR(200) NULL,
        rating INT NOT NULL DEFAULT 5,
        comment NVARCHAR(MAX) NOT NULL,
        subject NVARCHAR(100) NULL,
        date DATETIME NOT NULL DEFAULT GETDATE()
    );
    PRINT 'TeacherReview table created.';
END
GO

-- Seed Data for TeacherReview
IF NOT EXISTS (SELECT 1 FROM TeacherReview)
BEGIN
    INSERT INTO TeacherReview (teacherName, parentName, studentName, rating, comment, subject)
    VALUES 
    ('Ms. Alisha', 'Ahmad Ali', 'Shehrya Ali', 5, 'Very clear homework instructions and supportive guidance.', 'Mathematics'),
    ('Mr. Ali', 'Fahad Ali', 'Muhammad Ali', 4, 'Good practice questions. Would appreciate earlier diary postings.', 'Science');
    PRINT 'TeacherReview seed data inserted.';
END
GO

-- =====================================================
-- 3. LeaveApplication Table
-- =====================================================
IF OBJECT_ID('LeaveApplication', 'U') IS NULL
BEGIN
    CREATE TABLE LeaveApplication (
        id INT IDENTITY(1,1) PRIMARY KEY,
        studentName NVARCHAR(200) NOT NULL,
        className NVARCHAR(100) NULL,
        parentName NVARCHAR(200) NOT NULL,
        reason NVARCHAR(MAX) NOT NULL,
        fromDate NVARCHAR(50) NOT NULL,
        toDate NVARCHAR(50) NULL,
        type NVARCHAR(100) NOT NULL DEFAULT 'Medical Leave',
        status NVARCHAR(50) NOT NULL DEFAULT 'Pending', -- 'Pending', 'Approved', 'Rejected'
        appliedDate DATETIME NOT NULL DEFAULT GETDATE()
    );
    PRINT 'LeaveApplication table created.';
END
GO

-- Seed Data for LeaveApplication
IF NOT EXISTS (SELECT 1 FROM LeaveApplication)
BEGIN
    INSERT INTO LeaveApplication (studentName, className, parentName, reason, fromDate, toDate, type, status)
    VALUES 
    ('Muhammad Ali', 'Grade 6-A', 'Fahad Ali', 'Fever and doctor advised 2 days bed rest.', 'Oct 25, 2023', 'Oct 26, 2023', 'Medical Leave', 'Approved'),
    ('Sarah Khan', 'Grade 4-B', 'Umar Khan', 'Family wedding out of city.', 'Nov 01, 2023', 'Nov 03, 2023', 'Casual Leave', 'Pending');
    PRINT 'LeaveApplication seed data inserted.';
END
GO

-- =====================================================
-- 4. NurseryPhoto Table
-- =====================================================
IF OBJECT_ID('NurseryPhoto', 'U') IS NULL
BEGIN
    CREATE TABLE NurseryPhoto (
        id INT IDENTITY(1,1) PRIMARY KEY,
        studentName NVARCHAR(200) NULL,
        className NVARCHAR(100) NULL DEFAULT 'Nursery-A',
        caption NVARCHAR(500) NOT NULL,
        photoUrl NVARCHAR(MAX) NULL,
        uploadedBy NVARCHAR(200) NOT NULL,
        includedInChart BIT NOT NULL DEFAULT 0,
        date DATETIME NOT NULL DEFAULT GETDATE()
    );
    PRINT 'NurseryPhoto table created.';
END
GO

-- Seed Data for NurseryPhoto
IF NOT EXISTS (SELECT 1 FROM NurseryPhoto)
BEGIN
    INSERT INTO NurseryPhoto (studentName, className, caption, photoUrl, uploadedBy, includedInChart)
    VALUES 
    ('Muhammad Ali', 'Nursery-A', 'Family Picnic Day at Lake Park!', 'https://images.unsplash.com/photo-1511895426328-dc8714191300?w=500&q=80', 'Fahad Ali', 1),
    ('Sarah Khan', 'Nursery-A', 'Birthday Celebration at Home 🎂', 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=500&q=80', 'Umar Khan', 0);
    PRINT 'NurseryPhoto seed data inserted.';
END
GO

-- =====================================================
-- 5. ExamResult Table
-- =====================================================
IF OBJECT_ID('ExamResult', 'U') IS NULL
BEGIN
    CREATE TABLE ExamResult (
        id INT IDENTITY(1,1) PRIMARY KEY,
        studentName NVARCHAR(200) NOT NULL,
        className NVARCHAR(100) NULL,
        examTitle NVARCHAR(200) NOT NULL,
        subject NVARCHAR(100) NOT NULL,
        marksObtained INT NOT NULL,
        totalMarks INT NOT NULL DEFAULT 100,
        grade NVARCHAR(10) NULL,
        teacherComments NVARCHAR(MAX) NULL,
        date DATETIME NOT NULL DEFAULT GETDATE()
    );
    PRINT 'ExamResult table created.';
END
GO

-- Seed Data for ExamResult
IF NOT EXISTS (SELECT 1 FROM ExamResult)
BEGIN
    INSERT INTO ExamResult (studentName, className, examTitle, subject, marksObtained, totalMarks, grade, teacherComments)
    VALUES 
    ('Shehrya Ali', 'Grade 10-B', 'Mid-Term Quiz 1', 'Mathematics', 48, 50, 'A+', 'Outstanding performance! Showed deep conceptual understanding of algebra.'),
    ('Shehrya Ali', 'Grade 10-B', 'First Term Physics Exam', 'Science', 85, 100, 'A', 'Good work in theory; practice numerical problems more closely.'),
    ('Muhammad Ali', 'Grade 6-A', 'English Grammar Test', 'English', 38, 40, 'A+', 'Excellent essay composition and grammar score.');
    PRINT 'ExamResult seed data inserted.';
END
GO

-- =====================================================
-- 6. SchoolNotice Table
-- =====================================================
IF OBJECT_ID('SchoolNotice', 'U') IS NULL
BEGIN
    CREATE TABLE SchoolNotice (
        id INT IDENTITY(1,1) PRIMARY KEY,
        title NVARCHAR(200) NOT NULL,
        content NVARCHAR(MAX) NOT NULL,
        targetAudience NVARCHAR(100) NOT NULL DEFAULT 'All Parents',
        sentBy NVARCHAR(200) NOT NULL DEFAULT 'Principal',
        category NVARCHAR(100) NOT NULL DEFAULT 'Notice',
        date DATETIME NOT NULL DEFAULT GETDATE()
    );
    PRINT 'SchoolNotice table created.';
END
GO

-- Seed Data for SchoolNotice
IF NOT EXISTS (SELECT 1 FROM SchoolNotice)
BEGIN
    INSERT INTO SchoolNotice (title, content, targetAudience, sentBy, category)
    VALUES 
    ('Annual Parent Teacher Meeting (PTM) Announced', 'The annual PTM for first term evaluation is scheduled for next Friday from 9:00 AM to 2:00 PM. Please book your time slot in the PTM tab.', 'All Parents', 'Principal', 'Event'),
    ('Winter Uniform Transition Guidelines', 'Students are required to wear complete winter blazer and sweater starting November 1st.', 'All Parents', 'Admin Office', 'Notice');
    PRINT 'SchoolNotice seed data inserted.';
END
GO

-- =====================================================
-- 7. PtmAppointment Table
-- =====================================================
IF OBJECT_ID('PtmAppointment', 'U') IS NULL
BEGIN
    CREATE TABLE PtmAppointment (
        id INT IDENTITY(1,1) PRIMARY KEY,
        parentName NVARCHAR(200) NOT NULL,
        teacherName NVARCHAR(200) NOT NULL,
        studentName NVARCHAR(200) NULL,
        className NVARCHAR(100) NULL,
        requestedDate NVARCHAR(50) NOT NULL,
        requestedTime NVARCHAR(50) NULL,
        topic NVARCHAR(500) NULL,
        status NVARCHAR(50) NOT NULL DEFAULT 'Pending' -- 'Pending', 'Confirmed', 'Completed'
    );
    PRINT 'PtmAppointment table created.';
END
GO

-- Seed Data for PtmAppointment
IF NOT EXISTS (SELECT 1 FROM PtmAppointment)
BEGIN
    INSERT INTO PtmAppointment (parentName, teacherName, studentName, className, requestedDate, requestedTime, topic, status)
    VALUES 
    ('Fahad Ali', 'Mr. Ali', 'Muhammad Ali', 'Grade 6-A', 'Nov 03, 2023', '10:30 AM', 'Discuss mid-term science progress and focus during class.', 'Confirmed'),
    ('Ahmad Ali', 'Ms. Alisha', 'Shehrya Ali', 'Grade 10-B', 'Nov 03, 2023', '11:15 AM', 'Advanced Math track preparation for final exams.', 'Pending');
    PRINT 'PtmAppointment seed data inserted.';
END
GO

-- =====================================================
-- 8. Tutor Table
-- =====================================================
IF OBJECT_ID('Tutor', 'U') IS NULL
BEGIN
    CREATE TABLE Tutor (
        id INT IDENTITY(1,1) PRIMARY KEY,
        name NVARCHAR(200) NOT NULL,
        email NVARCHAR(255) NOT NULL,
        phoneno NVARCHAR(50) NULL,
        password NVARCHAR(255) NOT NULL
    );
    PRINT 'Tutor table created.';
END
GO

-- Seed Data for Tutor
IF NOT EXISTS (SELECT 1 FROM Tutor)
BEGIN
    INSERT INTO Tutor (name, email, phoneno, password)
    VALUES ('Home Tutor', 'tutor@hometuition.com', '+1(555)999-0001', 'tut12345');
    PRINT 'Tutor seed data inserted.';
END
GO

PRINT '=== All New Modules SQL Tables Created Successfully! ===';
GO
