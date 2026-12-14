-- Run this script in SQL Server Management Studio to add the Sid column to Parent and create Complaint table.

-- 1. Add Sid (Student ID) to Parent table if it doesn't exist
IF NOT EXISTS (
    SELECT * 
    FROM sys.columns 
    WHERE object_id = OBJECT_ID('Parent') AND name = 'sid'
)
BEGIN
    ALTER TABLE Parent ADD sid INT NULL;
    PRINT 'sid column added to Parent table successfully.';
END
ELSE
BEGIN
    PRINT 'sid column already exists in Parent table.';
END

-- 2. Create Complaint table
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Complaint' and xtype='U')
BEGIN
    CREATE TABLE Complaint (
        id INT IDENTITY(1,1) PRIMARY KEY,
        parentId INT NOT NULL,
        teacherName NVARCHAR(255) NOT NULL,
        message NVARCHAR(MAX) NOT NULL,
        date DATETIME DEFAULT GETDATE()
    );
    PRINT 'Complaint table created successfully.';
END
ELSE
BEGIN
    PRINT 'Complaint table already exists.';
END
