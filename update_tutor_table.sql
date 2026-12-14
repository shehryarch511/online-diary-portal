-- ============================================================
-- Run this on your SQL Server to fix the Tutor table
-- Open SQL Server Management Studio, connect to OnlineDiaryDB,
-- and run this entire script.
-- ============================================================

USE OnlineDiaryDB;
GO

-- Add parentId column if it does not exist
IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_NAME = 'Tutor' AND COLUMN_NAME = 'parentId'
)
BEGIN
    ALTER TABLE Tutor ADD parentId INT NULL;
    PRINT '✅ parentId column added to Tutor table.';
END
ELSE
    PRINT '⚠ parentId already exists. Skipped.';
GO

-- Add sid column if it does not exist
IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_NAME = 'Tutor' AND COLUMN_NAME = 'sid'
)
BEGIN
    ALTER TABLE Tutor ADD sid INT NULL;
    PRINT '✅ sid column added to Tutor table.';
END
ELSE
    PRINT '⚠ sid already exists. Skipped.';
GO

-- Add phoneno column if it does not exist
IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_NAME = 'Tutor' AND COLUMN_NAME = 'phoneno'
)
BEGIN
    ALTER TABLE Tutor ADD phoneno NVARCHAR(50) NULL;
    PRINT '✅ phoneno column added to Tutor table.';
END
ELSE
    PRINT '⚠ phoneno already exists. Skipped.';
GO

-- Add subject column (for subject-wise tutors, e.g. "All Subjects", "Mathematics")
IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_NAME = 'Tutor' AND COLUMN_NAME = 'subject'
)
BEGIN
    ALTER TABLE Tutor ADD subject NVARCHAR(200) NULL DEFAULT 'All Subjects';
    PRINT '✅ subject column added to Tutor table.';
END
ELSE
    PRINT '⚠ subject already exists. Skipped.';
GO

-- Verify final table structure
PRINT '';
PRINT '=== Final Tutor Table Columns ===';
SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE 
FROM INFORMATION_SCHEMA.COLUMNS 
WHERE TABLE_NAME = 'Tutor'
ORDER BY ORDINAL_POSITION;

PRINT '=== Tutor table update COMPLETE! Now you can add multiple subject-wise tutors per parent. ===';
GO
