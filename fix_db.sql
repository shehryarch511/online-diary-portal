-- Step 1: Dynamically find and drop any foreign keys referencing the Diary table
DECLARE @sql NVARCHAR(MAX) = N'';

SELECT @sql += N'ALTER TABLE ' + QUOTENAME(OBJECT_SCHEMA_NAME(parent_object_id))
    + '.' + QUOTENAME(OBJECT_NAME(parent_object_id)) 
    + ' DROP CONSTRAINT ' + QUOTENAME(name) + ';'
FROM sys.foreign_keys
WHERE referenced_object_id = OBJECT_ID('Diary');

EXEC sp_executesql @sql;

-- Step 2: Now we can safely drop the tables
IF OBJECT_ID('UpdateDiary', 'U') IS NOT NULL DROP TABLE UpdateDiary;
IF OBJECT_ID('UpdateDairy', 'U') IS NOT NULL DROP TABLE UpdateDairy;
IF OBJECT_ID('Diary', 'U') IS NOT NULL DROP TABLE Diary;

-- Step 3: Recreate the tables with the correct schema
CREATE TABLE Diary (
    id INT IDENTITY(1,1) PRIMARY KEY,
    date DATETIME NOT NULL,
    description NVARCHAR(MAX) NULL,
    type NVARCHAR(50) NULL,
    class NVARCHAR(100) NULL,
    subject NVARCHAR(100) NULL,
    teacher NVARCHAR(100) NULL,
    teacherNote NVARCHAR(MAX) NULL
);

CREATE TABLE UpdateDiary (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    cid INT NULL,
    tid INT NULL,
    sid INT NULL,
    did INT FOREIGN KEY REFERENCES Diary(id) NULL
);
