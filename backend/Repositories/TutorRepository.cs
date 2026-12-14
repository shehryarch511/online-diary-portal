using Dapper;
using OnlineDiaryAPI.Data;
using OnlineDiaryAPI.DTOs;

namespace OnlineDiaryAPI.Repositories
{
    public class TutorRepository
    {
        private readonly SqlConnectionFactory _db;
        private static bool _tutorColsChecked = false;

        public TutorRepository(SqlConnectionFactory db)
        {
            _db = db;
        }

        private async Task EnsureTutorColumnsAsync(System.Data.IDbConnection conn)
        {
            if (_tutorColsChecked) return;
            try
            {
                string sql = @"
                IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Tutor' AND COLUMN_NAME = 'status')
                    ALTER TABLE Tutor ADD status NVARCHAR(50) NULL DEFAULT 'Pending';
                IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Tutor' AND COLUMN_NAME = 'location')
                    ALTER TABLE Tutor ADD location NVARCHAR(255) NULL;
                IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Tutor' AND COLUMN_NAME = 'availableSlots')
                    ALTER TABLE Tutor ADD availableSlots NVARCHAR(255) NULL;
                IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Tutor' AND COLUMN_NAME = 'fees')
                    ALTER TABLE Tutor ADD fees NVARCHAR(100) NULL;
                IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Tutor' AND COLUMN_NAME = 'experience')
                    ALTER TABLE Tutor ADD experience NVARCHAR(255) NULL;
                IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Tutor' AND COLUMN_NAME = 'targetClasses')
                    ALTER TABLE Tutor ADD targetClasses NVARCHAR(255) NULL;
                IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Tutor' AND COLUMN_NAME = 'studentIds')
                    ALTER TABLE Tutor ADD studentIds NVARCHAR(500) NULL;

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
                END
                ";
                await conn.ExecuteAsync(sql);
                _tutorColsChecked = true;
            }
            catch { }
        }

        // Get ALL tutors (principal view)
        public async Task<IEnumerable<TutorDto>> GetAll()
        {
            using var conn = _db.CreateConnection();
            await EnsureTutorColumnsAsync(conn);
            string sql = "SELECT * FROM Tutor ORDER BY id DESC";
            return await conn.QueryAsync<TutorDto>(sql);
        }

        // Get only approved unassigned tutors (pool — parentId IS NULL AND (status IS NULL OR status = 'Approved'))
        public async Task<IEnumerable<TutorDto>> GetPool()
        {
            using var conn = _db.CreateConnection();
            await EnsureTutorColumnsAsync(conn);

            var columns = (await conn.QueryAsync<string>(
                "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Tutor'"
            )).ToHashSet(StringComparer.OrdinalIgnoreCase);

            string sql = columns.Contains("status") 
                ? "SELECT * FROM Tutor WHERE parentId IS NULL AND (status IS NULL OR LOWER(status) = 'approved') ORDER BY id DESC"
                : "SELECT * FROM Tutor WHERE parentId IS NULL ORDER BY id DESC";

            return await conn.QueryAsync<TutorDto>(sql);
        }

        // Get tutors assigned to a specific parent
        public async Task<IEnumerable<TutorDto>> GetByParentId(int parentId)
        {
            using var conn = _db.CreateConnection();
            await EnsureTutorColumnsAsync(conn);
            string sql = "SELECT * FROM Tutor WHERE parentId = @ParentId ORDER BY id DESC";
            return await conn.QueryAsync<TutorDto>(sql, new { ParentId = parentId });
        }

        // Parent selects a tutor from the pool — assigns parentId, primary sid, and multi-child studentIds
        public async Task<bool> AssignToParent(int tutorId, int parentId, int? sid, string? studentIds = null)
        {
            using var conn = _db.CreateConnection();
            await EnsureTutorColumnsAsync(conn);
            string resolvedStudentIds = !string.IsNullOrWhiteSpace(studentIds)
                ? studentIds.Trim()
                : (sid.HasValue ? sid.Value.ToString() : "");
            string sql = "UPDATE Tutor SET parentId = @ParentId, sid = @Sid, studentIds = @StudentIds WHERE id = @TutorId";
            int rows = await conn.ExecuteAsync(sql, new
            {
                TutorId = tutorId,
                ParentId = parentId,
                Sid = sid,
                StudentIds = string.IsNullOrWhiteSpace(resolvedStudentIds) ? null : resolvedStudentIds
            });
            return rows > 0;
        }

        // Principal approves tutor
        public async Task<bool> Approve(int id)
        {
            using var conn = _db.CreateConnection();
            await EnsureTutorColumnsAsync(conn);
            string sql = "UPDATE Tutor SET status = 'Approved' WHERE id = @Id";
            int rows = await conn.ExecuteAsync(sql, new { Id = id });
            return rows > 0;
        }

        // Principal rejects tutor
        public async Task<bool> Reject(int id)
        {
            using var conn = _db.CreateConnection();
            await EnsureTutorColumnsAsync(conn);
            string sql = "UPDATE Tutor SET status = 'Rejected' WHERE id = @Id";
            int rows = await conn.ExecuteAsync(sql, new { Id = id });
            return rows > 0;
        }

        // Principal suspends tutor (keeps record in database; hides from parents & blocks login until re-approved)
        public async Task<bool> Suspend(int id)
        {
            using var conn = _db.CreateConnection();
            await EnsureTutorColumnsAsync(conn);
            string sql = "UPDATE Tutor SET status = 'Suspended' WHERE id = @Id";
            int rows = await conn.ExecuteAsync(sql, new { Id = id });
            return rows > 0;
        }

        // Parent unassigns a tutor (keeps tutor record in database and returns them to the pool)
        public async Task<bool> UnassignFromParent(int id)
        {
            using var conn = _db.CreateConnection();
            await EnsureTutorColumnsAsync(conn);
            string sql = "UPDATE Tutor SET parentId = NULL, sid = NULL, studentIds = NULL WHERE id = @Id";
            int rows = await conn.ExecuteAsync(sql, new { Id = id });
            return rows > 0;
        }

        public async Task<TutorDto?> Login(string email, string password)
        {
            using var conn = _db.CreateConnection();
            await EnsureTutorColumnsAsync(conn);
            var q = email?.Trim() ?? "";
            var phoneQ = q.Replace("-", "").Replace(" ", "");
            string sql = @"
SELECT * FROM Tutor
WHERE (
    LOWER(LTRIM(RTRIM(ISNULL(email, '')))) = LOWER(@Query)
    OR LOWER(LTRIM(RTRIM(ISNULL(name, '')))) = LOWER(@Query)
    OR REPLACE(REPLACE(LTRIM(RTRIM(ISNULL(phoneno, ''))), '-', ''), ' ', '') = @PhoneQuery
)
AND LTRIM(RTRIM(ISNULL(password, ''))) = @Password";
            return await conn.QueryFirstOrDefaultAsync<TutorDto>(sql, new { Query = q, PhoneQuery = phoneQ, Password = password?.Trim() ?? "" });
        }

        public async Task<TutorDto> Insert(TutorDto tutor)
        {
            using var conn = _db.CreateConnection();
            await EnsureTutorColumnsAsync(conn);

            // Check which columns exist in the Tutor table
            var columns = (await conn.QueryAsync<string>(
                "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Tutor'"
            )).ToHashSet(StringComparer.OrdinalIgnoreCase);

            var colList = new List<string> { "name", "email", "password" };
            var paramList = new List<string> { "@Name", "@Email", "@Password" };

            if (columns.Contains("phoneno")) { colList.Add("phoneno"); paramList.Add("@Phoneno"); }
            if (columns.Contains("parentId")) { colList.Add("parentId"); paramList.Add("@ParentId"); }
            if (columns.Contains("sid")) { colList.Add("sid"); paramList.Add("@Sid"); }
            if (columns.Contains("subject")) { colList.Add("subject"); paramList.Add("@Subject"); }
            if (columns.Contains("status")) { colList.Add("status"); paramList.Add("@Status"); }
            if (columns.Contains("location")) { colList.Add("location"); paramList.Add("@Location"); }
            if (columns.Contains("availableSlots")) { colList.Add("availableSlots"); paramList.Add("@AvailableSlots"); }
            if (columns.Contains("fees")) { colList.Add("fees"); paramList.Add("@Fees"); }
            if (columns.Contains("experience")) { colList.Add("experience"); paramList.Add("@Experience"); }
            if (columns.Contains("targetClasses")) { colList.Add("targetClasses"); paramList.Add("@TargetClasses"); }

            string sql = $@"INSERT INTO Tutor ({string.Join(", ", colList)})
                            VALUES ({string.Join(", ", paramList)});
                            SELECT CAST(SCOPE_IDENTITY() AS INT);";

            int newId = await conn.ExecuteScalarAsync<int>(sql, tutor);
            tutor.Id = newId;
            return tutor;
        }

        public async Task<bool> Delete(int id)
        {
            using var conn = _db.CreateConnection();
            string sql = "DELETE FROM Tutor WHERE id = @Id";
            int rows = await conn.ExecuteAsync(sql, new { Id = id });
            return rows > 0;
        }

        // ==========================================
        // TUTOR INQUIRIES (Parent <-> Tutor Chat/Q&A)
        // ==========================================
        public async Task<IEnumerable<TutorInquiryDto>> GetInquiries(int? tutorId, int? parentId)
        {
            using var conn = _db.CreateConnection();
            await EnsureTutorColumnsAsync(conn);

            string sql = "SELECT * FROM TutorInquiry WHERE 1=1";
            if (tutorId.HasValue) sql += " AND tutorId = @TutorId";
            if (parentId.HasValue) sql += " AND parentId = @ParentId";
            sql += " ORDER BY id DESC";

            return await conn.QueryAsync<TutorInquiryDto>(sql, new { TutorId = tutorId, ParentId = parentId });
        }

        public async Task<TutorInquiryDto> AddInquiry(TutorInquiryDto dto)
        {
            using var conn = _db.CreateConnection();
            await EnsureTutorColumnsAsync(conn);

            string sql = @"
            INSERT INTO TutorInquiry 
            (tutorId, tutorName, parentId, parentName, parentPhone, studentName, locationQuery, slotsQuery, feesOffer, message, status, date)
            VALUES 
            (@TutorId, @TutorName, @ParentId, @ParentName, @ParentPhone, @StudentName, @LocationQuery, @SlotsQuery, @FeesOffer, @Message, 'Pending', GETDATE());
            SELECT CAST(SCOPE_IDENTITY() AS INT);";

            int newId = await conn.ExecuteScalarAsync<int>(sql, dto);
            dto.Id = newId;
            return dto;
        }

        public async Task<bool> ReplyInquiry(int inquiryId, string reply)
        {
            using var conn = _db.CreateConnection();
            await EnsureTutorColumnsAsync(conn);

            string sql = "UPDATE TutorInquiry SET reply = @Reply, status = 'Replied' WHERE id = @Id";
            int rows = await conn.ExecuteAsync(sql, new { Id = inquiryId, Reply = reply });
            return rows > 0;
        }
    }
}
