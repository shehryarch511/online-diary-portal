using Dapper;
using OnlineDiaryAPI.Data;
using OnlineDiaryAPI.DTOs;

namespace OnlineDiaryAPI.Repositories
{
    public class TeacherRepository
    {
        private readonly SqlConnectionFactory _db;

        public TeacherRepository(SqlConnectionFactory db)
        {
            _db = db;
        }

        private async Task EnsureTeacherSchemaAsync()
        {
            try
            {
                using var conn = _db.CreateConnection();
                // Ensure 'subject' column exists in Teacher table
                string sqlAddSubject = @"
IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Teacher' AND COLUMN_NAME = 'subject')
BEGIN
    ALTER TABLE Teacher ADD subject VARCHAR(100) NULL;
END";
                await conn.ExecuteAsync(sqlAddSubject);

                // Ensure 'teacherType' column exists in Teacher table
                string sqlAddTeacherType = @"
IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Teacher' AND COLUMN_NAME = 'teacherType')
BEGIN
    ALTER TABLE Teacher ADD teacherType VARCHAR(50) NULL DEFAULT 'SubjectTeacher';
END";
                await conn.ExecuteAsync(sqlAddTeacherType);

                // Ensure 'qualification' and 'experience' columns exist in Teacher table
                string sqlAddQualExp = @"
IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Teacher' AND COLUMN_NAME = 'qualification')
BEGIN
    ALTER TABLE Teacher ADD qualification VARCHAR(150) NULL;
END
IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Teacher' AND COLUMN_NAME = 'experience')
BEGIN
    ALTER TABLE Teacher ADD experience VARCHAR(150) NULL;
END";
                await conn.ExecuteAsync(sqlAddQualExp);

                // Drop unique constraint on phoneno if it exists
                string sqlDropUniquePhone = @"
DECLARE @constraintName NVARCHAR(200);
SELECT @constraintName = i.name 
FROM sys.indexes i
INNER JOIN sys.index_columns ic ON i.object_id = ic.object_id AND i.index_id = ic.index_id
INNER JOIN sys.columns c ON ic.object_id = c.object_id AND ic.column_id = c.column_id
WHERE i.object_id = OBJECT_ID('Teacher') AND c.name = 'phoneno' AND i.is_unique = 1;

IF @constraintName IS NOT NULL
BEGIN
    EXEC('ALTER TABLE Teacher DROP CONSTRAINT [' + @constraintName + ']');
END";
                await conn.ExecuteAsync(sqlDropUniquePhone);
            }
            catch { }
        }

        // GET ALL
        public async Task<IEnumerable<TeacherDto>> GetAll()
        {
            await EnsureTeacherSchemaAsync();
            using var conn = _db.CreateConnection();

            string sql = "SELECT * FROM Teacher";

            return await conn.QueryAsync<TeacherDto>(sql);
        }

        // GET BY ID
        public async Task<TeacherDto?> GetById(int id)
        {
            await EnsureTeacherSchemaAsync();
            using var conn = _db.CreateConnection();

            string sql = "SELECT * FROM Teacher WHERE tid = @id";

            return await conn.QueryFirstOrDefaultAsync<TeacherDto>(sql, new { id });
        }

        // GET BY EMAIL
        public async Task<TeacherDto?> GetByEmail(string email)
        {
            await EnsureTeacherSchemaAsync();
            using var conn = _db.CreateConnection();

            string sql = "SELECT * FROM Teacher WHERE email = @email";

            return await conn.QueryFirstOrDefaultAsync<TeacherDto>(sql, new { email });
        }

        // GET CLASS TEACHER BY CID
        public async Task<TeacherDto?> GetClassTeacherByCid(int cid)
        {
            await EnsureTeacherSchemaAsync();
            using var conn = _db.CreateConnection();

            string sql = "SELECT * FROM Teacher WHERE cid = @cid AND teacherType = 'ClassTeacher'";

            return await conn.QueryFirstOrDefaultAsync<TeacherDto>(sql, new { cid });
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

        private static string BuildCombinedSubjects(TeacherDto dto)
        {
            var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var ordered = new List<string>();

            void AddSub(string? raw)
            {
                if (string.IsNullOrWhiteSpace(raw)) return;
                foreach (var part in raw.Split(',', StringSplitOptions.RemoveEmptyEntries))
                {
                    var clean = part.Trim();
                    if (!string.IsNullOrEmpty(clean) && seen.Add(clean))
                        ordered.Add(clean);
                }
            }

            if (dto.Assignments != null)
            {
                foreach (var a in dto.Assignments)
                {
                    if (a.Subjects == null) continue;
                    foreach (var s in a.Subjects) AddSub(s);
                }
            }

            AddSub(dto.Subject);
            return string.Join(", ", ordered);
        }

        private static List<(int cid, string subject)> ExtractRequestedPairs(TeacherDto dto)
        {
            var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var pairs = new List<(int cid, string subject)>();

            void AddPair(int cid, string? rawSub)
            {
                if (cid <= 0 || string.IsNullOrWhiteSpace(rawSub)) return;
                var clean = rawSub.Trim();
                var key = $"{cid}|{clean.ToLowerInvariant()}";
                if (seen.Add(key))
                    pairs.Add((cid, clean));
            }

            if (dto.Assignments != null && dto.Assignments.Count > 0)
            {
                foreach (var a in dto.Assignments)
                {
                    if (a.Cid <= 0 || a.Subjects == null) continue;
                    foreach (var s in a.Subjects)
                        AddPair(a.Cid, s);
                }
            }
            else
            {
                var classIds = new HashSet<int>();
                if (dto.ClassIds != null)
                {
                    foreach (var cid in dto.ClassIds)
                    {
                        if (cid > 0) classIds.Add(cid);
                    }
                }
                if (dto.Cid.HasValue && dto.Cid.Value > 0)
                {
                    classIds.Add(dto.Cid.Value);
                }

                var subjects = (dto.Subject ?? string.Empty)
                    .Split(',', StringSplitOptions.RemoveEmptyEntries)
                    .Select(s => s.Trim())
                    .Where(s => !string.IsNullOrEmpty(s))
                    .Distinct(StringComparer.OrdinalIgnoreCase)
                    .ToList();

                foreach (var cid in classIds)
                {
                    foreach (var sub in subjects)
                        AddPair(cid, sub);
                }
            }

            return pairs;
        }

        public async Task<string?> ValidateClassSubjectConflictsAsync(TeacherDto dto, int? excludeTid = null)
        {
            var requestedPairs = ExtractRequestedPairs(dto);
            if (requestedPairs.Count == 0) return null;

            using var conn = _db.CreateConnection();
            int skipTid = excludeTid ?? 0;

            // Load existing (cid, subject) assignments from Teaches for other teachers
            var existingMap = new Dictionary<string, (string TeacherName, string ClassLabel, string SubjectName)>(StringComparer.OrdinalIgnoreCase);

            var teachesRows = await conn.QueryAsync<(int Cid, string Cname, string? Section, string Sname, string Tname)>(@"
SELECT te.cid AS Cid, c.cname AS Cname, c.section AS Section, s.sname AS Sname, t.tname AS Tname
FROM Teaches te
INNER JOIN Teacher t ON te.tid = t.tid
INNER JOIN Subject s ON te.sid = s.sid
INNER JOIN Class c ON te.cid = c.cid
WHERE te.tid <> @SkipTid", new { SkipTid = skipTid });

            foreach (var row in teachesRows)
            {
                if (string.IsNullOrWhiteSpace(row.Sname)) continue;
                var clsLabel = string.IsNullOrWhiteSpace(row.Section) ? row.Cname : $"{row.Cname} ({row.Section})";
                var key = $"{row.Cid}|{row.Sname.Trim().ToLowerInvariant()}";
                if (!existingMap.ContainsKey(key))
                    existingMap[key] = (row.Tname, clsLabel, row.Sname.Trim());
            }

            // Also check Teacher.cid + Teacher.subject fallback ONLY for legacy records that have no Teaches rows
            var teacherRows = await conn.QueryAsync<(int Cid, string Cname, string? Section, string? Subject, string Tname)>(@"
SELECT t.cid AS Cid, c.cname AS Cname, c.section AS Section, t.subject AS Subject, t.tname AS Tname
FROM Teacher t
INNER JOIN Class c ON t.cid = c.cid
WHERE t.tid <> @SkipTid
  AND t.cid IS NOT NULL
  AND t.subject IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM Teaches te WHERE te.tid = t.tid)", new { SkipTid = skipTid });

            foreach (var row in teacherRows)
            {
                if (string.IsNullOrWhiteSpace(row.Subject)) continue;
                var clsLabel = string.IsNullOrWhiteSpace(row.Section) ? row.Cname : $"{row.Cname} ({row.Section})";
                foreach (var part in row.Subject.Split(',', StringSplitOptions.RemoveEmptyEntries))
                {
                    var cleanSub = part.Trim();
                    if (string.IsNullOrEmpty(cleanSub)) continue;
                    var key = $"{row.Cid}|{cleanSub.ToLowerInvariant()}";
                    if (!existingMap.ContainsKey(key))
                        existingMap[key] = (row.Tname, clsLabel, cleanSub);
                }
            }

            var conflicts = new List<string>();
            foreach (var (cid, sub) in requestedPairs)
            {
                var key = $"{cid}|{sub.ToLowerInvariant()}";
                if (existingMap.TryGetValue(key, out var owner))
                {
                    conflicts.Add($"{owner.ClassLabel} — {owner.SubjectName} (already assigned to {owner.TeacherName})");
                }
            }

            if (conflicts.Count > 0)
            {
                return $"Duplicate class-subject assignment not allowed: {string.Join("; ", conflicts)}. Each subject in a class can only be assigned to one teacher.";
            }

            return null;
        }

        private async Task RefreshTeacherSubjectSummaryAsync(System.Data.IDbConnection conn, int otherTid)
        {
            var remainingSubjects = (await conn.QueryAsync<string>(@"
SELECT DISTINCT s.sname
FROM Teaches te
INNER JOIN Subject s ON te.sid = s.sid
WHERE te.tid = @OtherTid
ORDER BY s.sname", new { OtherTid = otherTid })).ToList();

            string? updatedSubject = remainingSubjects.Count > 0
                ? string.Join(", ", remainingSubjects)
                : null;

            await conn.ExecuteAsync(
                "UPDATE Teacher SET subject = @Sub WHERE tid = @OtherTid",
                new { Sub = updatedSubject, OtherTid = otherTid });
        }

        private async Task<TeacherDto?> ReleaseExistingClassTeacherBeforeWriteAsync(System.Data.IDbConnection conn, int? excludeTid, TeacherDto dto)
        {
            if (!dto.AllowReassign || !string.Equals(dto.TeacherType, "ClassTeacher", StringComparison.OrdinalIgnoreCase) || !dto.Cid.HasValue || dto.Cid.Value <= 0)
                return null;

            var prevCt = await conn.QueryFirstOrDefaultAsync<TeacherDto>(
                "SELECT TOP 1 * FROM Teacher WHERE cid = @Cid AND teacherType = 'ClassTeacher' AND (@SkipTid IS NULL OR tid <> @SkipTid)",
                new { Cid = dto.Cid.Value, SkipTid = excludeTid });

            if (prevCt != null)
            {
                // Release targetCid BEFORE inserting/updating dto so unique index UQ_Teacher_ClassTeacher_Cid is never violated
                await conn.ExecuteAsync(
                    "UPDATE Teacher SET cid = NULL, teacherType = 'SubjectTeacher' WHERE tid = @PrevTid",
                    new { PrevTid = prevCt.Tid });
                try
                {
                    await conn.ExecuteAsync(
                        "UPDATE Class SET classTeacherId = NULL WHERE cid = @Cid",
                        new { Cid = dto.Cid.Value });
                }
                catch { }
            }

            return prevCt;
        }

        private async Task FinalizeClassTeacherReassignmentAsync(System.Data.IDbConnection conn, int tid, TeacherDto dto, int? oldCid, TeacherDto? prevCt)
        {
            try
            {
                await conn.ExecuteAsync("UPDATE Class SET classTeacherId = NULL WHERE classTeacherId = @Tid", new { Tid = tid });

                if (!string.Equals(dto.TeacherType, "ClassTeacher", StringComparison.OrdinalIgnoreCase) || !dto.Cid.HasValue || dto.Cid.Value <= 0)
                {
                    return;
                }

                int targetCid = dto.Cid.Value;

                if (prevCt != null && dto.AllowReassign && dto.SwapClassTeacher && oldCid.HasValue && oldCid.Value > 0 && oldCid.Value != targetCid)
                {
                    int swapToCid = oldCid.Value;

                    // Read prevCt's subject IDs before moving them from targetCid -> swapToCid
                    var prevSubIds = (await conn.QueryAsync<int>(
                        "SELECT DISTINCT sid FROM Teaches WHERE tid = @PrevTid AND cid = @TargetCid",
                        new { PrevTid = prevCt.Tid, TargetCid = targetCid })).ToList();

                    if (prevSubIds.Count == 0 && !string.IsNullOrWhiteSpace(prevCt.Subject))
                    {
                        foreach (var part in prevCt.Subject.Split(',', StringSplitOptions.RemoveEmptyEntries))
                        {
                            var clean = part.Trim();
                            if (!string.IsNullOrEmpty(clean))
                            {
                                prevSubIds.Add(await ResolveOrCreateSubjectIdAsync(conn, clean));
                            }
                        }
                    }

                    // Now that tid has moved off swapToCid, safely assign prevCt to swapToCid
                    await conn.ExecuteAsync(
                        "UPDATE Teacher SET cid = @SwapToCid, teacherType = 'ClassTeacher' WHERE tid = @PrevTid",
                        new { SwapToCid = swapToCid, PrevTid = prevCt.Tid });
                    await conn.ExecuteAsync(
                        "UPDATE Class SET classTeacherId = @PrevTid WHERE cid = @SwapToCid",
                        new { PrevTid = prevCt.Tid, SwapToCid = swapToCid });

                    // Clear tid's old Teaches in swapToCid and prevCt's old Teaches in targetCid
                    await conn.ExecuteAsync("DELETE FROM Teaches WHERE tid = @Tid AND cid = @SwapToCid", new { Tid = tid, SwapToCid = swapToCid });
                    await conn.ExecuteAsync("DELETE FROM Teaches WHERE tid = @PrevTid AND cid = @TargetCid", new { PrevTid = prevCt.Tid, TargetCid = targetCid });

                    foreach (var sid in prevSubIds.Distinct())
                    {
                        int conflictCount = await conn.ExecuteScalarAsync<int>(
                            "SELECT COUNT(1) FROM Teaches WHERE cid = @SwapToCid AND sid = @Sid AND tid <> @PrevTid",
                            new { SwapToCid = swapToCid, Sid = sid, PrevTid = prevCt.Tid });
                        if (conflictCount == 0)
                        {
                            await conn.ExecuteAsync(
                                "INSERT INTO Teaches (cid, tid, sid) VALUES (@SwapToCid, @PrevTid, @Sid)",
                                new { SwapToCid = swapToCid, PrevTid = prevCt.Tid, Sid = sid });
                        }
                    }
                }

                await conn.ExecuteAsync("UPDATE Class SET classTeacherId = @Tid WHERE cid = @Cid", new { Tid = tid, Cid = targetCid });
            }
            catch { }
        }

        private async Task SyncTeachesAsync(System.Data.IDbConnection conn, int tid, TeacherDto dto)
        {
            // Clear existing Teaches rows for this teacher before inserting current assignments
            await conn.ExecuteAsync("DELETE FROM Teaches WHERE tid = @tid", new { tid });

            var pairs = ExtractRequestedPairs(dto);

            var subjectIdCache = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
            var inserted = new HashSet<(int cid, int sid)>();
            var affectedOtherTids = new HashSet<int>();

            foreach (var (cid, subjectName) in pairs)
            {
                if (!subjectIdCache.TryGetValue(subjectName, out int sid))
                {
                    sid = await ResolveOrCreateSubjectIdAsync(conn, subjectName);
                    subjectIdCache[subjectName] = sid;
                }

                if (dto.AllowReassign)
                {
                    var previousOwners = await conn.QueryAsync<int>(
                        "SELECT DISTINCT tid FROM Teaches WHERE cid = @Cid AND sid = @Sid AND tid <> @Tid",
                        new { Cid = cid, Sid = sid, Tid = tid });

                    foreach (var ownerTid in previousOwners)
                        affectedOtherTids.Add(ownerTid);

                    await conn.ExecuteAsync(
                        "DELETE FROM Teaches WHERE cid = @Cid AND sid = @Sid AND tid <> @Tid",
                        new { Cid = cid, Sid = sid, Tid = tid });
                }

                if (inserted.Add((cid, sid)))
                {
                    await conn.ExecuteAsync(
                        "INSERT INTO Teaches (cid, tid, sid) VALUES (@Cid, @Tid, @Sid)",
                        new { Cid = cid, Tid = tid, Sid = sid });
                }
            }

            // Refresh subject summary on any teacher whose subject(s) were reassigned away
            foreach (var otherTid in affectedOtherTids)
            {
                await RefreshTeacherSubjectSummaryAsync(conn, otherTid);
            }
        }

        // INSERT
        public async Task<int> Add(TeacherDto dto)
        {
            await EnsureTeacherSchemaAsync();
            using var conn = _db.CreateConnection();

            if (string.IsNullOrWhiteSpace(dto.Phoneno)) dto.Phoneno = null;
            if (string.IsNullOrWhiteSpace(dto.TeacherType)) dto.TeacherType = "SubjectTeacher";

            var combinedSubjects = BuildCombinedSubjects(dto);
            if (!string.IsNullOrWhiteSpace(combinedSubjects))
                dto.Subject = combinedSubjects;

            var prevCt = await ReleaseExistingClassTeacherBeforeWriteAsync(conn, excludeTid: null, dto);

            string sql = @"
INSERT INTO Teacher (tname, email, phoneno, subject, password, cid, teacherType, qualification, experience) 
VALUES (@Tname, @Email, @Phoneno, @Subject, @Password, @Cid, @TeacherType, @Qualification, @Experience);
SELECT CAST(SCOPE_IDENTITY() as int);";

            int newTid = await conn.QuerySingleAsync<int>(sql, dto);
            await FinalizeClassTeacherReassignmentAsync(conn, newTid, dto, oldCid: null, prevCt);
            await SyncTeachesAsync(conn, newTid, dto);

            return newTid;
        }

        // UPDATE
        public async Task Update(TeacherDto dto)
        {
            await EnsureTeacherSchemaAsync();
            using var conn = _db.CreateConnection();

            var oldTeacher = await conn.QueryFirstOrDefaultAsync<TeacherDto>(
                "SELECT * FROM Teacher WHERE tid = @Tid", new { dto.Tid });
            int? oldCid = (oldTeacher != null && string.Equals(oldTeacher.TeacherType, "ClassTeacher", StringComparison.OrdinalIgnoreCase))
                ? oldTeacher.Cid
                : null;

            if (string.IsNullOrWhiteSpace(dto.Phoneno)) dto.Phoneno = null;
            if (string.IsNullOrWhiteSpace(dto.TeacherType)) dto.TeacherType = "SubjectTeacher";

            var combinedSubjects = BuildCombinedSubjects(dto);
            if (!string.IsNullOrWhiteSpace(combinedSubjects))
                dto.Subject = combinedSubjects;

            var prevCt = await ReleaseExistingClassTeacherBeforeWriteAsync(conn, excludeTid: dto.Tid, dto);

            string sql = @"
UPDATE Teacher 
SET tname = @Tname, 
    email = @Email, 
    phoneno = @Phoneno, 
    subject = @Subject,
    password = ISNULL(NULLIF(@Password, ''), password), 
    cid = @Cid,
    teacherType = @TeacherType,
    qualification = @Qualification,
    experience = @Experience
WHERE tid = @Tid";

            await conn.ExecuteAsync(sql, dto);

            await FinalizeClassTeacherReassignmentAsync(conn, dto.Tid, dto, oldCid, prevCt);

            // Only replace Teaches rows when assignment data is explicitly provided (or ClassTeacher is saved from Principal)
            if (dto.Assignments != null || dto.ClassIds != null || string.Equals(dto.TeacherType, "ClassTeacher", StringComparison.OrdinalIgnoreCase))
            {
                await SyncTeachesAsync(conn, dto.Tid, dto);
            }
        }

        // DELETE
        public async Task Delete(int id)
        {
            using var conn = _db.CreateConnection();

            try { await conn.ExecuteAsync("UPDATE Class SET classTeacherId = NULL WHERE classTeacherId = @id", new { id }); } catch { }
            await conn.ExecuteAsync("DELETE FROM Teaches WHERE tid = @id", new { id });
            await conn.ExecuteAsync("DELETE FROM Note WHERE tid = @id", new { id });

            string sql = "DELETE FROM Teacher WHERE tid = @id";

            await conn.ExecuteAsync(sql, new { id });
        }
    }
}