using Dapper;
using OnlineDiaryAPI.Data;
using OnlineDiaryAPI.DTOs;

namespace OnlineDiaryAPI.Repositories
{
    public class LeaveApplicationRepository
    {
        private readonly SqlConnectionFactory _db;

        public LeaveApplicationRepository(SqlConnectionFactory db)
        {
            _db = db;
        }

        public async Task<IEnumerable<LeaveApplicationDto>> GetAll()
        {
            using var conn = _db.CreateConnection();
            string sql = "SELECT * FROM LeaveApplication ORDER BY id DESC";
            return await conn.QueryAsync<LeaveApplicationDto>(sql);
        }

        public async Task Add(LeaveApplicationDto dto)
        {
            using var conn = _db.CreateConnection();
            string sql = @"
INSERT INTO LeaveApplication (studentName, className, parentName, reason, fromDate, toDate, type, status)
VALUES (@StudentName, @ClassName, @ParentName, @Reason, @FromDate, @ToDate, @Type, @Status)";
            await conn.ExecuteAsync(sql, dto);
        }

        public async Task UpdateStatus(int id, string status)
        {
            using var conn = _db.CreateConnection();
            string sql = "UPDATE LeaveApplication SET status = @status WHERE id = @id";
            await conn.ExecuteAsync(sql, new { id, status });
        }
    }
}
