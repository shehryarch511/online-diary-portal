USE OnlineDiaryDB;
GO

-- =====================================================
-- STEP 1: Drop foreign key constraints referencing Diary
-- =====================================================
DECLARE @sql NVARCHAR(MAX) = N'';
SELECT @sql += N'ALTER TABLE ' + QUOTENAME(OBJECT_SCHEMA_NAME(parent_object_id))
    + '.' + QUOTENAME(OBJECT_NAME(parent_object_id)) 
    + ' DROP CONSTRAINT ' + QUOTENAME(name) + ';'
FROM sys.foreign_keys
WHERE referenced_object_id = OBJECT_ID('Diary');
IF LEN(@sql) > 0
    EXEC sp_executesql @sql;
GO

-- =====================================================
-- STEP 2: Drop and recreate UpdateDiary (depends on Diary)
-- =====================================================
IF OBJECT_ID('UpdateDiary', 'U') IS NOT NULL 
    DROP TABLE UpdateDiary;
GO

-- =====================================================
-- STEP 3: Drop and recreate Diary with correct schema
-- =====================================================
IF OBJECT_ID('Diary', 'U') IS NOT NULL 
    DROP TABLE Diary;
GO

CREATE TABLE Diary (
    id INT IDENTITY(1,1) PRIMARY KEY,
    date DATETIME NOT NULL DEFAULT GETDATE(),
    description NVARCHAR(MAX) NULL,
    type NVARCHAR(50) NULL,
    class NVARCHAR(100) NULL,
    subject NVARCHAR(100) NULL,
    teacher NVARCHAR(100) NULL,
    teacherNote NVARCHAR(MAX) NULL
);
GO

-- Recreate UpdateDiary
CREATE TABLE UpdateDiary (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    cid INT NULL,
    tid INT NULL,
    sid INT NULL,
    did INT FOREIGN KEY REFERENCES Diary(id) NULL
);
GO

PRINT 'Diary and UpdateDiary recreated successfully.';
GO

-- =====================================================
-- STEP 4: Drop and recreate Complaint with correct schema
-- =====================================================
IF OBJECT_ID('Complaint', 'U') IS NOT NULL 
    DROP TABLE Complaint;
GO

CREATE TABLE Complaint (
    id INT IDENTITY(1,1) PRIMARY KEY,
    parentId INT NULL,
    teacherName NVARCHAR(200) NULL,
    message NVARCHAR(MAX) NULL,
    date DATETIME NOT NULL DEFAULT GETDATE()
);
GO

PRINT 'Complaint table recreated successfully.';
GO

-- =====================================================
-- STEP 5: Ensure Student has email column
-- =====================================================
IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_NAME = 'Student' AND COLUMN_NAME = 'email'
)
BEGIN
    ALTER TABLE Student ADD email NVARCHAR(255) NULL;
    PRINT 'Added email column to Student table.';
END
ELSE
    PRINT 'Student.email already exists.';
GO

-- =====================================================
-- STEP 6: Ensure Parent has sid column
-- =====================================================
IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_NAME = 'Parent' AND COLUMN_NAME = 'sid'
)
BEGIN
    ALTER TABLE Parent ADD sid INT NULL;
    PRINT 'Added sid column to Parent table.';
END
ELSE
    PRINT 'Parent.sid already exists.';
GO

-- =====================================================
-- STEP 7: Insert seed data for principal (if none exists)
-- =====================================================
IF NOT EXISTS (SELECT 1 FROM Principal)
BEGIN
    INSERT INTO Principal (pname, email, password) 
    VALUES ('Sir Imran', 'principal@school.com', 'imr12345');
    PRINT 'Principal seed data inserted.';
END
GO

-- =====================================================
-- STEP 8: Final verification
-- =====================================================
SELECT TABLE_NAME, COLUMN_NAME 
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_NAME IN ('Diary', 'Complaint', 'Student', 'Parent', 'Teacher', 'Principal')
ORDER BY TABLE_NAME, ORDINAL_POSITION;
GO

PRINT '=== OnlineDiaryDB schema fix complete! ===';
GO
