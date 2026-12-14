using Dapper;
using OnlineDiaryAPI.Data;
using OnlineDiaryAPI.DTOs;

namespace OnlineDiaryAPI.Repositories
{
    public class ParentMessageRepository
    {
        private readonly SqlConnectionFactory _db;
        private static bool _tableChecked = false;

        public ParentMessageRepository(SqlConnectionFactory db)
        {
            _db = db;
        }

        private async Task EnsureTableAsync()
        {
            if (_tableChecked) return;
            try
            {
                using var conn = _db.CreateConnection();
                string sql = @"
IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'ParentMessage')
BEGIN
    CREATE TABLE ParentMessage (
        id INT IDENTITY(1,1) PRIMARY KEY,
        parentId INT NULL,
        parentName NVARCHAR(150) NULL,
        studentName NVARCHAR(150) NULL,
        className NVARCHAR(100) NULL,
        teacherName NVARCHAR(150) NOT NULL,
        subject NVARCHAR(100) NULL,
        messageText NVARCHAR(MAX) NULL,
        voiceNote NVARCHAR(MAX) NULL,
        replyText NVARCHAR(MAX) NULL,
        replyVoiceNote NVARCHAR(MAX) NULL,
        createdAt DATETIME DEFAULT GETDATE()
    );
END";
                await conn.ExecuteAsync(sql);
                _tableChecked = true;
            }
            catch { }
        }

        public async Task<IEnumerable<ParentMessageDto>> GetAll()
        {
            await EnsureTableAsync();
            using var conn = _db.CreateConnection();
            string sql = "SELECT * FROM ParentMessage ORDER BY createdAt DESC";
            return await conn.QueryAsync<ParentMessageDto>(sql);
        }

        public async Task<IEnumerable<ParentMessageDto>> GetByTeacher(string teacherName)
        {
            await EnsureTableAsync();
            using var conn = _db.CreateConnection();
            string sql = "SELECT * FROM ParentMessage WHERE LOWER(teacherName) = LOWER(@TeacherName) ORDER BY createdAt DESC";
            return await conn.QueryAsync<ParentMessageDto>(sql, new { TeacherName = teacherName.Trim() });
        }

        public async Task<IEnumerable<ParentMessageDto>> GetByParent(int parentId)
        {
            await EnsureTableAsync();
            using var conn = _db.CreateConnection();
            string sql = "SELECT * FROM ParentMessage WHERE parentId = @ParentId ORDER BY createdAt DESC";
            return await conn.QueryAsync<ParentMessageDto>(sql, new { ParentId = parentId });
        }

        public async Task<int> Add(ParentMessageDto dto)
        {
            await EnsureTableAsync();
            if (dto.CreatedAt == default) dto.CreatedAt = DateTime.Now;
            using var conn = _db.CreateConnection();
            string sql = @"
INSERT INTO ParentMessage (parentId, parentName, studentName, className, teacherName, subject, messageText, voiceNote, createdAt)
VALUES (@ParentId, @ParentName, @StudentName, @ClassName, @TeacherName, @Subject, @MessageText, @VoiceNote, @CreatedAt);
SELECT CAST(SCOPE_IDENTITY() as int);";

            return await conn.QuerySingleAsync<int>(sql, dto);
        }

        public async Task<bool> Reply(int id, string? replyText, string? replyVoiceNote)
        {
            await EnsureTableAsync();
            using var conn = _db.CreateConnection();
            string sql = "UPDATE ParentMessage SET replyText = @ReplyText, replyVoiceNote = @ReplyVoiceNote WHERE id = @Id";
            int rows = await conn.ExecuteAsync(sql, new { Id = id, ReplyText = replyText, ReplyVoiceNote = replyVoiceNote });
            return rows > 0;
        }

        public async Task Delete(int id)
        {
            await EnsureTableAsync();
            using var conn = _db.CreateConnection();
            string sql = "DELETE FROM ParentMessage WHERE id = @id";
            await conn.ExecuteAsync(sql, new { id });
        }
    }
}
