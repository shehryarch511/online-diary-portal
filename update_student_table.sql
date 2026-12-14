-- Run this script in SQL Server Management Studio to add the 'email' column to the Student table.
-- If the email column already exists, this will safely do nothing.

IF NOT EXISTS (
    SELECT * 
    FROM sys.columns 
    WHERE object_id = OBJECT_ID('Student') AND name = 'email'
)
BEGIN
    ALTER TABLE Student ADD email NVARCHAR(255) NULL;
    PRINT 'Email column added to Student table successfully.';
END
ELSE
BEGIN
    PRINT 'Email column already exists in Student table.';
END
