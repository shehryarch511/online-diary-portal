USE OnlineDiaryDB;
GO

-- Add status, location, availableSlots, fees, experience to Tutor table
IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_NAME = 'Tutor' AND COLUMN_NAME = 'status'
)
BEGIN
    ALTER TABLE Tutor ADD status NVARCHAR(50) NULL DEFAULT 'Pending';
    PRINT 'Added status column to Tutor table.';
END
GO

IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_NAME = 'Tutor' AND COLUMN_NAME = 'location'
)
BEGIN
    ALTER TABLE Tutor ADD location NVARCHAR(255) NULL;
    PRINT 'Added location column to Tutor table.';
END
GO

IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_NAME = 'Tutor' AND COLUMN_NAME = 'availableSlots'
)
BEGIN
    ALTER TABLE Tutor ADD availableSlots NVARCHAR(255) NULL;
    PRINT 'Added availableSlots column to Tutor table.';
END
GO

IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_NAME = 'Tutor' AND COLUMN_NAME = 'fees'
)
BEGIN
    ALTER TABLE Tutor ADD fees NVARCHAR(100) NULL;
    PRINT 'Added fees column to Tutor table.';
END
GO

IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_NAME = 'Tutor' AND COLUMN_NAME = 'experience'
)
BEGIN
    ALTER TABLE Tutor ADD experience NVARCHAR(255) NULL;
    PRINT 'Added experience column to Tutor table.';
END
GO

-- Create TutorInquiry table for Parent <-> Tutor inquiry conversations
IF OBJECT_ID('TutorInquiry', 'U') IS NULL
BEGIN
    CREATE TABLE TutorInquiry (
        id INT IDENTITY(1,1) PRIMARY KEY,
        tutorId INT NOT NULL,
        tutorName NVARCHAR(200) NULL,
        parentId INT NULL,
        parentName NVARCHAR(200) NULL,
        parentPhone NVARCHAR(50) NULL,
        studentName NVARCHAR(200) NULL,
        locationQuery NVARCHAR(MAX) NULL,
        slotsQuery NVARCHAR(MAX) NULL,
        feesOffer NVARCHAR(100) NULL,
        message NVARCHAR(MAX) NULL,
        reply NVARCHAR(MAX) NULL,
        status NVARCHAR(50) NOT NULL DEFAULT 'Pending',
        date DATETIME NOT NULL DEFAULT GETDATE()
    );
    PRINT 'TutorInquiry table created.';
END
GO

PRINT 'Tutor approval & inquiry database setup complete.';
GO
