using Dapper;
using OnlineDiaryAPI.Data;
using OnlineDiaryAPI.DTOs;

namespace OnlineDiaryAPI.Repositories
{
    public class FinanceNoticeRepository
    {
        private readonly SqlConnectionFactory _db;

        public FinanceNoticeRepository(SqlConnectionFactory db)
        {
            _db = db;
        }

        public async Task<IEnumerable<FinanceNoticeDto>> GetAll()
        {
            using var conn = _db.CreateConnection();
            string sql = "SELECT * FROM FinanceNotice ORDER BY id DESC";
            return await conn.QueryAsync<FinanceNoticeDto>(sql);
        }

        public async Task Add(FinanceNoticeDto dto)
        {
            using var conn = _db.CreateConnection();
            string sql = @"
INSERT INTO FinanceNotice (title, description, amount, dueDate, targetType, targetName, status)
VALUES (@Title, @Description, @Amount, @DueDate, @TargetType, @TargetName, @Status)";
            await conn.ExecuteAsync(sql, dto);
        }

        public async Task<bool> Update(FinanceNoticeDto dto)
        {
            using var conn = _db.CreateConnection();
            string sql = @"
UPDATE FinanceNotice
SET title = @Title,
    description = @Description,
    amount = @Amount,
    dueDate = @DueDate,
    targetType = @TargetType,
    targetName = @TargetName,
    status = @Status
WHERE id = @Id";
            int rows = await conn.ExecuteAsync(sql, dto);
            return rows > 0;
        }

        public async Task<bool> Delete(int id)
        {
            using var conn = _db.CreateConnection();
            string sql = "DELETE FROM FinanceNotice WHERE id = @Id";
            int rows = await conn.ExecuteAsync(sql, new { Id = id });
            return rows > 0;
        }
    }
}
