using Dapper;
using OnlineDiaryAPI.Data;
using OnlineDiaryAPI.DTOs;

namespace OnlineDiaryAPI.Repositories
{
    public class ComplaintRepository
    {
        private readonly SqlConnectionFactory _db;
        private static bool _schemaChecked = false;

        public ComplaintRepository(SqlConnectionFactory db)
        {
            _db = db;
        }

        private async Task EnsureSchemaAsync(System.Data.IDbConnection conn)
        {
            if (_schemaChecked) return;
            try
            {
                string sql = @"
IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Complaint' AND COLUMN_NAME = 'status')
BEGIN
    ALTER TABLE Complaint ADD status NVARCHAR(50) NOT NULL DEFAULT 'Pending';
END";
                await conn.ExecuteAsync(sql);
                _schemaChecked = true;
            }
            catch { }
        }

        public async Task<IEnumerable<ComplaintDto>> GetAll()
        {
            using var conn = _db.CreateConnection();
            await EnsureSchemaAsync(conn);
            string sql = "SELECT * FROM Complaint ORDER BY id DESC";
            return await conn.QueryAsync<ComplaintDto>(sql);
        }

        public async Task Add(ComplaintDto dto)
        {
            if (dto.Date == default) dto.Date = DateTime.Now;
            if (string.IsNullOrWhiteSpace(dto.Status)) dto.Status = "Pending";
            using var conn = _db.CreateConnection();
            await EnsureSchemaAsync(conn);
            string sql = "INSERT INTO Complaint (parentId, teacherName, message, status, date) VALUES (@ParentId, @TeacherName, @Message, @Status, @Date)";
            await conn.ExecuteAsync(sql, dto);
        }

        public async Task<bool> UpdateStatus(int id, string status)
        {
            using var conn = _db.CreateConnection();
            await EnsureSchemaAsync(conn);
            string sql = "UPDATE Complaint SET status = @Status WHERE id = @Id";
            int rows = await conn.ExecuteAsync(sql, new { Id = id, Status = status });
            return rows > 0;
        }
    }
}
