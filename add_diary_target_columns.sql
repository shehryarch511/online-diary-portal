USE OnlineDiaryDB;
GO

-- Ensure Diary table has columns for targeting whole class vs single student
IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_NAME = 'Diary' AND COLUMN_NAME = 'targetType'
)
BEGIN
    ALTER TABLE Diary ADD targetType NVARCHAR(50) NULL DEFAULT 'class';
    PRINT 'Added targetType column to Diary table.';
END
ELSE
    PRINT 'Diary.targetType already exists.';
GO

IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_NAME = 'Diary' AND COLUMN_NAME = 'studentId'
)
BEGIN
    ALTER TABLE Diary ADD studentId INT NULL;
    PRINT 'Added studentId column to Diary table.';
END
ELSE
    PRINT 'Diary.studentId already exists.';
GO

IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_NAME = 'Diary' AND COLUMN_NAME = 'studentName'
)
BEGIN
    ALTER TABLE Diary ADD studentName NVARCHAR(200) NULL;
    PRINT 'Added studentName column to Diary table.';
END
ELSE
    PRINT 'Diary.studentName already exists.';
GO

PRINT 'Diary student targeting columns setup completed successfully.';
GO
