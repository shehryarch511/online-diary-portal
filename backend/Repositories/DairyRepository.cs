using Dapper;
using OnlineDiaryAPI.Data;
using OnlineDiaryAPI.DTOs;

namespace OnlineDiaryAPI.Repositories
{
    public class DiaryRepository
    {
        private readonly SqlConnectionFactory _db;

        public DiaryRepository(SqlConnectionFactory db)
        {
            _db = db;
        }

        // GET ALL
        public async Task<IEnumerable<DiaryDto>> GetAll()
        {
            using var conn = _db.CreateConnection();
            string sql = "SELECT * FROM Diary";
            return await conn.QueryAsync<DiaryDto>(sql);
        }

        // GET BY ID
        public async Task<DiaryDto> GetById(int id)
        {
            using var conn = _db.CreateConnection();
            string sql = "SELECT * FROM Diary WHERE id = @id";
            return await conn.QueryFirstOrDefaultAsync<DiaryDto>(sql, new { id });
        }

        private static bool _columnsChecked = false;

        private async Task EnsureColumnsAsync(System.Data.IDbConnection conn)
        {
            if (_columnsChecked) return;
            try
            {
                string alterSql = @"
                IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Diary' AND COLUMN_NAME = 'targetType')
                    ALTER TABLE Diary ADD targetType NVARCHAR(50) NULL;
                IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Diary' AND COLUMN_NAME = 'studentId')
                    ALTER TABLE Diary ADD studentId INT NULL;
                IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Diary' AND COLUMN_NAME = 'studentName')
                    ALTER TABLE Diary ADD studentName NVARCHAR(200) NULL;
                IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Diary' AND COLUMN_NAME = 'voiceNote')
                    ALTER TABLE Diary ADD voiceNote NVARCHAR(MAX) NULL;
                ";
                await conn.ExecuteAsync(alterSql);
                _columnsChecked = true;
            }
            catch
            {
                // Soft fail if DB permissions don't allow ALTER
            }
        }

        // INSERT
        public async Task Add(DiaryDto dto)
        {
            if (dto.Date == default) dto.Date = DateTime.Now;
            using var conn = _db.CreateConnection();
            await EnsureColumnsAsync(conn);

            var columns = (await conn.QueryAsync<string>(
                "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Diary'"
            )).ToHashSet(StringComparer.OrdinalIgnoreCase);

            var colList = new List<string> { "date", "description", "type", "class", "subject", "teacher", "teacherNote" };
            var paramList = new List<string> { "@Date", "@Description", "@Type", "@Class", "@Subject", "@Teacher", "@TeacherNote" };

            if (columns.Contains("targetType"))
            {
                colList.Add("targetType");
                paramList.Add("@TargetType");
            }
            if (columns.Contains("studentId"))
            {
                colList.Add("studentId");
                paramList.Add("@StudentId");
            }
            if (columns.Contains("studentName"))
            {
                colList.Add("studentName");
                paramList.Add("@StudentName");
            }
            if (columns.Contains("voiceNote"))
            {
                colList.Add("voiceNote");
                paramList.Add("@VoiceNote");
            }

            string sql = $@"
INSERT INTO Diary ({string.Join(", ", colList)}) 
VALUES ({string.Join(", ", paramList)})";

            await conn.ExecuteAsync(sql, dto);
        }

        // UPDATE
        public async Task Update(DiaryDto dto)
        {
            using var conn = _db.CreateConnection();
            await EnsureColumnsAsync(conn);

            var columns = (await conn.QueryAsync<string>(
                "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Diary'"
            )).ToHashSet(StringComparer.OrdinalIgnoreCase);

            var setClauses = new List<string>
            {
                "date = @Date",
                "description = @Description",
                "type = @Type",
                "class = @Class",
                "subject = @Subject",
                "teacher = @Teacher",
                "teacherNote = @TeacherNote"
            };

            if (columns.Contains("targetType")) setClauses.Add("targetType = @TargetType");
            if (columns.Contains("studentId")) setClauses.Add("studentId = @StudentId");
            if (columns.Contains("studentName")) setClauses.Add("studentName = @StudentName");
            if (columns.Contains("voiceNote")) setClauses.Add("voiceNote = @VoiceNote");

            string sql = $@"
UPDATE Diary 
SET {string.Join(", ", setClauses)}
WHERE id = @Id";

            await conn.ExecuteAsync(sql, dto);
        }

        // DELETE
        public async Task Delete(int id)
        {
            using var conn = _db.CreateConnection();
            string sql = "DELETE FROM Diary WHERE id = @id";
            await conn.ExecuteAsync(sql, new { id });
        }

        // DELETE ALL
        public async Task DeleteAll()
        {
            using var conn = _db.CreateConnection();
            string sql = "DELETE FROM Diary";
            await conn.ExecuteAsync(sql);
        }

        // DELETE BY TEACHER
        public async Task DeleteByTeacher(string teacher)
        {
            using var conn = _db.CreateConnection();
            string sql = "DELETE FROM Diary WHERE teacher = @teacher";
            await conn.ExecuteAsync(sql, new { teacher });
        }
    }
}