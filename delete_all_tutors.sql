-- ============================================================
-- Database Cleanup: Delete ALL Tutors
-- Run this in SQL Server Management Studio
-- ============================================================

USE OnlineDiaryDB;
GO

-- Show existing tutors before deletion
PRINT '=== Tutors BEFORE deletion ===';
SELECT id, name, email FROM Tutor;
GO

-- Delete ALL rows from Tutor table
DELETE FROM Tutor;
GO

-- Confirm deletion
PRINT '=== Tutors AFTER deletion (should be empty) ===';
SELECT id, name, email FROM Tutor;

PRINT '✅ All tutors have been removed from the database.';
GO
