using Dapper;
using OnlineDiaryAPI.Data;
using OnlineDiaryAPI.DTOs;

namespace OnlineDiaryAPI.Repositories
{
    public class PtmAppointmentRepository
    {
        private readonly SqlConnectionFactory _db;

        public PtmAppointmentRepository(SqlConnectionFactory db)
        {
            _db = db;
        }

        public async Task<IEnumerable<PtmAppointmentDto>> GetAll()
        {
            using var conn = _db.CreateConnection();
            string sql = "SELECT * FROM PtmAppointment ORDER BY id DESC";
            return await conn.QueryAsync<PtmAppointmentDto>(sql);
        }

        public async Task Add(PtmAppointmentDto dto)
        {
            using var conn = _db.CreateConnection();
            string sql = @"
INSERT INTO PtmAppointment (parentName, teacherName, studentName, className, requestedDate, requestedTime, topic, status)
VALUES (@ParentName, @TeacherName, @StudentName, @ClassName, @RequestedDate, @RequestedTime, @Topic, @Status)";
            await conn.ExecuteAsync(sql, dto);
        }

        public async Task UpdateStatus(int id, string status)
        {
            using var conn = _db.CreateConnection();
            string sql = "UPDATE PtmAppointment SET status = @status WHERE id = @id";
            await conn.ExecuteAsync(sql, new { id, status });
        }
    }
}
