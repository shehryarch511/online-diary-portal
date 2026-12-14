using Dapper;
using OnlineDiaryAPI.Data;
using OnlineDiaryAPI.DTOs;

namespace OnlineDiaryAPI.Repositories
{
    public class ClassRepository
    {
        private readonly SqlConnectionFactory _db;

        public ClassRepository(SqlConnectionFactory db)
        {
            _db = db;
        }

        private async Task EnsureClassSchemaAsync()
        {
            try
            {
                using var conn = _db.CreateConnection();
                string sql = @"
IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Class' AND COLUMN_NAME = 'capacity')
    ALTER TABLE Class ADD capacity INT NULL;
IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Class' AND COLUMN_NAME = 'roomNo')
    ALTER TABLE Class ADD roomNo VARCHAR(50) NULL;
IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Class' AND COLUMN_NAME = 'classTeacherId')
    ALTER TABLE Class ADD classTeacherId INT NULL;";
                await conn.ExecuteAsync(sql);
            }
            catch { }
        }

        // GET ALL
        public async Task<IEnumerable<ClassDto>> GetAll()
        {
            await EnsureClassSchemaAsync();
            using var conn = _db.CreateConnection();

            string sql = @"
SELECT c.cid, c.cname, c.section, c.capacity, c.roomNo,
       COALESCE(ct.tid, c.classTeacherId) AS classTeacherId,
       COALESCE(ct.tname, ct2.tname) AS classTeacherName
FROM Class c
OUTER APPLY (
    SELECT TOP 1 t.tid, t.tname
    FROM Teacher t
    WHERE t.cid = c.cid AND t.teacherType = 'ClassTeacher'
) ct
LEFT JOIN Teacher ct2 ON c.classTeacherId = ct2.tid
ORDER BY c.cid";

            return await conn.QueryAsync<ClassDto>(sql);
        }

        // GET BY ID
        public async Task<ClassDto?> GetById(int id)
        {
            await EnsureClassSchemaAsync();
            using var conn = _db.CreateConnection();

            string sql = @"
SELECT c.cid, c.cname, c.section, c.capacity, c.roomNo,
       COALESCE(ct.tid, c.classTeacherId) AS classTeacherId,
       COALESCE(ct.tname, ct2.tname) AS classTeacherName
FROM Class c
OUTER APPLY (
    SELECT TOP 1 t.tid, t.tname
    FROM Teacher t
    WHERE t.cid = c.cid AND t.teacherType = 'ClassTeacher'
) ct
LEFT JOIN Teacher ct2 ON c.classTeacherId = ct2.tid
WHERE c.cid = @id";

            return await conn.QueryFirstOrDefaultAsync<ClassDto>(sql, new { id });
        }

        public async Task<string?> ValidateClassAsync(ClassDto dto, int? excludeCid = null)
        {
            await EnsureClassSchemaAsync();
            using var conn = _db.CreateConnection();

            if (string.IsNullOrWhiteSpace(dto.Cname))
                return "Class name is required.";
            if (string.IsNullOrWhiteSpace(dto.Section))
                return "Class section is required.";
            if (dto.Capacity.HasValue && dto.Capacity.Value <= 0)
                return "Student capacity must be greater than 0.";

            var dup = await conn.ExecuteScalarAsync<int>(@"
SELECT COUNT(1) FROM Class
WHERE LOWER(LTRIM(RTRIM(cname))) = LOWER(LTRIM(RTRIM(@Cname)))
  AND LOWER(LTRIM(RTRIM(ISNULL(section, '')))) = LOWER(LTRIM(RTRIM(@Section)))
  AND (@ExcludeCid IS NULL OR cid <> @ExcludeCid)",
                new { Cname = dto.Cname.Trim(), Section = dto.Section.Trim(), ExcludeCid = excludeCid });

            if (dup > 0)
                return $"Class '{dto.Cname.Trim()} ({dto.Section.Trim()})' already exists.";

            if (excludeCid.HasValue && dto.Capacity.HasValue)
            {
                var enrolledCount = await conn.ExecuteScalarAsync<int>(
                    "SELECT COUNT(1) FROM Student WHERE cid = @Cid",
                    new { Cid = excludeCid.Value });
                if (dto.Capacity.Value < enrolledCount)
                    return $"Student capacity ({dto.Capacity.Value}) cannot be less than currently enrolled students ({enrolledCount}).";
            }

            if (!dto.AllowReassign && dto.ClassTeacherId.HasValue && dto.ClassTeacherId.Value > 0)
            {
                var otherClass = await conn.QueryFirstOrDefaultAsync<(string Tname, string Cname, string? Section)?>(@"
SELECT TOP 1 t.tname AS Tname, c.cname AS Cname, c.section AS Section
FROM Teacher t
INNER JOIN Class c ON t.cid = c.cid
WHERE t.tid = @Tid
  AND t.teacherType = 'ClassTeacher'
  AND (@ExcludeCid IS NULL OR t.cid <> @ExcludeCid)",
                    new { Tid = dto.ClassTeacherId.Value, ExcludeCid = excludeCid });

                if (otherClass.HasValue)
                {
                    var otherLabel = string.IsNullOrWhiteSpace(otherClass.Value.Section)
                        ? otherClass.Value.Cname
                        : $"{otherClass.Value.Cname} ({otherClass.Value.Section})";
                    return $"{otherClass.Value.Tname} is already the Class Teacher of {otherLabel}.";
                }
            }

            return null;
        }

        private async Task<int> ResolveOrCreateSubjectIdAsync(System.Data.IDbConnection conn, string subjectName)
        {
            var clean = subjectName.Trim();
            var existingId = await conn.QueryFirstOrDefaultAsync<int?>(
                "SELECT TOP 1 sid FROM Subject WHERE LOWER(LTRIM(RTRIM(sname))) = LOWER(@Name)",
                new { Name = clean });

            if (existingId.HasValue && existingId.Value > 0)
                return existingId.Value;

            return await conn.QuerySingleAsync<int>(
                "INSERT INTO Subject (sname) VALUES (@Name); SELECT CAST(SCOPE_IDENTITY() as int);",
                new { Name = clean });
        }

        private async Task AssignTeacherSubjectsToClassAsync(System.Data.IDbConnection conn, int tid, int cid)
        {
            await conn.ExecuteAsync("DELETE FROM Teaches WHERE tid = @Tid", new { Tid = tid });

            var subjectRaw = await conn.QueryFirstOrDefaultAsync<string?>(
                "SELECT subject FROM Teacher WHERE tid = @Tid",
                new { Tid = tid });

            if (!string.IsNullOrWhiteSpace(subjectRaw))
            {
                var subjects = subjectRaw
                    .Split(',', StringSplitOptions.RemoveEmptyEntries)
                    .Select(s => s.Trim())
                    .Where(s => !string.IsNullOrEmpty(s))
                    .Distinct(StringComparer.OrdinalIgnoreCase);

                var insertedSids = new HashSet<int>();
                foreach (var sub in subjects)
                {
                    int sid = await ResolveOrCreateSubjectIdAsync(conn, sub);
                    if (!insertedSids.Add(sid)) continue;

                    int conflictCount = await conn.ExecuteScalarAsync<int>(
                        "SELECT COUNT(1) FROM Teaches WHERE cid = @Cid AND sid = @Sid AND tid <> @Tid",
                        new { Cid = cid, Sid = sid, Tid = tid });

                    if (conflictCount == 0)
                    {
                        await conn.ExecuteAsync(
                            "INSERT INTO Teaches (cid, tid, sid) VALUES (@Cid, @Tid, @Sid)",
                            new { Cid = cid, Tid = tid, Sid = sid });
                    }
                }
            }
        }

        private async Task SyncClassTeacherAsync(System.Data.IDbConnection conn, int cid, int? classTeacherId, bool swapIfOccupied = false)
        {
            // Check who was previously ClassTeacher of this class (cid)
            var oldCtTid = await conn.QueryFirstOrDefaultAsync<int?>(@"
SELECT TOP 1 tid FROM Teacher
WHERE cid = @Cid AND teacherType = 'ClassTeacher'
  AND (@NewTid IS NULL OR tid <> @NewTid)",
                new { Cid = cid, NewTid = classTeacherId });

            // Check if the incoming teacher was ClassTeacher of another class
            int? incomingOldCid = null;
            if (classTeacherId.HasValue && classTeacherId.Value > 0)
            {
                incomingOldCid = await conn.QueryFirstOrDefaultAsync<int?>(@"
SELECT TOP 1 cid FROM Teacher
WHERE tid = @Tid AND teacherType = 'ClassTeacher' AND cid IS NOT NULL AND cid <> @Cid",
                    new { Tid = classTeacherId.Value, Cid = cid });
            }

            if (swapIfOccupied && oldCtTid.HasValue && incomingOldCid.HasValue && classTeacherId.HasValue && oldCtTid.Value != classTeacherId.Value)
            {
                int prevTid = oldCtTid.Value;
                int newTid = classTeacherId.Value;
                int otherCid = incomingOldCid.Value;

                // Temporarily release both teachers' cid so unique index UQ_Teacher_ClassTeacher_Cid is never violated during swap
                await conn.ExecuteAsync(
                    "UPDATE Teacher SET cid = NULL WHERE tid IN (@PrevTid, @NewTid)",
                    new { PrevTid = prevTid, NewTid = newTid });

                // Swap both Class Teachers cleanly
                await conn.ExecuteAsync(
                    "UPDATE Teacher SET cid = @OtherCid, teacherType = 'ClassTeacher' WHERE tid = @PrevTid",
                    new { OtherCid = otherCid, PrevTid = prevTid });
                await conn.ExecuteAsync(
                    "UPDATE Class SET classTeacherId = @PrevTid WHERE cid = @OtherCid",
                    new { PrevTid = prevTid, OtherCid = otherCid });

                await conn.ExecuteAsync(
                    "UPDATE Teacher SET cid = @Cid, teacherType = 'ClassTeacher' WHERE tid = @NewTid",
                    new { Cid = cid, NewTid = newTid });
                await conn.ExecuteAsync(
                    "UPDATE Class SET classTeacherId = @NewTid WHERE cid = @Cid",
                    new { NewTid = newTid, Cid = cid });

                // Clear both teachers' Teaches first so their swapped classes have no stale conflicts
                await conn.ExecuteAsync("DELETE FROM Teaches WHERE tid IN (@PrevTid, @NewTid)", new { PrevTid = prevTid, NewTid = newTid });
                await AssignTeacherSubjectsToClassAsync(conn, newTid, cid);
                await AssignTeacherSubjectsToClassAsync(conn, prevTid, otherCid);
                return;
            }

            // Release any previous ClassTeacher of this class who is no longer assigned here
            await conn.ExecuteAsync(@"
UPDATE Teacher
SET cid = NULL,
    teacherType = CASE WHEN teacherType = 'ClassTeacher' THEN 'SubjectTeacher' ELSE teacherType END
WHERE cid = @Cid AND teacherType = 'ClassTeacher'
  AND (@NewTid IS NULL OR tid <> @NewTid)",
                new { Cid = cid, NewTid = classTeacherId });

            if (classTeacherId.HasValue && classTeacherId.Value > 0)
            {
                int tid = classTeacherId.Value;

                // Clear classTeacherId from any other class pointing to this teacher
                await conn.ExecuteAsync(
                    "UPDATE Class SET classTeacherId = NULL WHERE classTeacherId = @Tid AND cid <> @Cid",
                    new { Tid = tid, Cid = cid });

                // Assign this teacher as ClassTeacher of this class
                await conn.ExecuteAsync(
                    "UPDATE Teacher SET cid = @Cid, teacherType = 'ClassTeacher' WHERE tid = @Tid",
                    new { Cid = cid, Tid = tid });

                await AssignTeacherSubjectsToClassAsync(conn, tid, cid);
            }
        }

        // INSERT
        public async Task<int> Add(ClassDto dto)
        {
            await EnsureClassSchemaAsync();
            using var conn = _db.CreateConnection();

            dto.Cname = dto.Cname.Trim();
            dto.Section = dto.Section.Trim();
            dto.RoomNo = string.IsNullOrWhiteSpace(dto.RoomNo) ? null : dto.RoomNo.Trim();

            string sql = @"
INSERT INTO Class (cname, section, capacity, roomNo, classTeacherId)
VALUES (@Cname, @Section, @Capacity, @RoomNo, @ClassTeacherId);
SELECT CAST(SCOPE_IDENTITY() as int);";

            int newCid = await conn.QuerySingleAsync<int>(sql, dto);
            await SyncClassTeacherAsync(conn, newCid, dto.ClassTeacherId, dto.SwapClassTeacher);
            return newCid;
        }

        // UPDATE
        public async Task Update(ClassDto dto)
        {
            await EnsureClassSchemaAsync();
            using var conn = _db.CreateConnection();

            dto.Cname = dto.Cname.Trim();
            dto.Section = dto.Section.Trim();
            dto.RoomNo = string.IsNullOrWhiteSpace(dto.RoomNo) ? null : dto.RoomNo.Trim();

            string sql = @"
UPDATE Class
SET cname = @Cname,
    section = @Section,
    capacity = @Capacity,
    roomNo = @RoomNo,
    classTeacherId = @ClassTeacherId
WHERE cid = @Cid";

            await conn.ExecuteAsync(sql, dto);
            await SyncClassTeacherAsync(conn, dto.Cid, dto.ClassTeacherId, dto.SwapClassTeacher);
        }

        public async Task<int> GetEnrolledStudentCount(int cid)
        {
            using var conn = _db.CreateConnection();
            return await conn.ExecuteScalarAsync<int>(
                "SELECT COUNT(1) FROM Student WHERE cid = @cid", new { cid });
        }

        // DELETE
        public async Task Delete(int id)
        {
            using var conn = _db.CreateConnection();

            await conn.ExecuteAsync(@"
UPDATE Teacher
SET cid = NULL,
    teacherType = CASE WHEN teacherType = 'ClassTeacher' THEN 'SubjectTeacher' ELSE teacherType END
WHERE cid = @id", new { id });

            await conn.ExecuteAsync("DELETE FROM Teaches WHERE cid = @id", new { id });
            await conn.ExecuteAsync("DELETE FROM Class WHERE cid = @id", new { id });
        }
    }
}