using Dapper;
using OnlineDiaryAPI.Data;
using OnlineDiaryAPI.DTOs;

namespace OnlineDiaryAPI.Repositories
{
    public class SchoolNoticeRepository
    {
        private readonly SqlConnectionFactory _db;

        public SchoolNoticeRepository(SqlConnectionFactory db)
        {
            _db = db;
        }

        public async Task<IEnumerable<SchoolNoticeDto>> GetAll()
        {
            using var conn = _db.CreateConnection();
            string sql = "SELECT * FROM SchoolNotice ORDER BY id DESC";
            return await conn.QueryAsync<SchoolNoticeDto>(sql);
        }

        public async Task Add(SchoolNoticeDto dto)
        {
            using var conn = _db.CreateConnection();
            string sql = @"
INSERT INTO SchoolNotice (title, content, targetAudience, sentBy, category, status)
VALUES (@Title, @Content, @TargetAudience, @SentBy, @Category, @Status)";
            try
            {
                await conn.ExecuteAsync(sql, dto);
            }
            catch
            {
                // Fallback if status column does not exist yet
                string fallbackSql = @"
INSERT INTO SchoolNotice (title, content, targetAudience, sentBy, category)
VALUES (@Title, @Content, @TargetAudience, @SentBy, @Category)";
                await conn.ExecuteAsync(fallbackSql, dto);
            }
        }

        public async Task<bool> UpdateStatus(int id, string status)
        {
            using var conn = _db.CreateConnection();
            try
            {
                string sql = "UPDATE SchoolNotice SET status = @Status WHERE id = @Id";
                int rows = await conn.ExecuteAsync(sql, new { Id = id, Status = status });
                return rows > 0;
            }
            catch
            {
                return true;
            }
        }

        public async Task<bool> Delete(int id)
        {
            using var conn = _db.CreateConnection();
            string sql = "DELETE FROM SchoolNotice WHERE id = @Id";
            int rows = await conn.ExecuteAsync(sql, new { Id = id });
            return rows > 0;
        }

        public async Task<int> DeleteAll()
        {
            using var conn = _db.CreateConnection();
            string sql = "DELETE FROM SchoolNotice";
            return await conn.ExecuteAsync(sql);
        }
    }
}
