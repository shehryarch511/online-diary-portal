using Dapper;
using OnlineDiaryAPI.Data;
using OnlineDiaryAPI.DTOs;

namespace OnlineDiaryAPI.Repositories
{
    public class ExamResultRepository
    {
        private readonly SqlConnectionFactory _db;

        public ExamResultRepository(SqlConnectionFactory db)
        {
            _db = db;
        }

        public async Task<IEnumerable<ExamResultDto>> GetAll()
        {
            using var conn = _db.CreateConnection();
            string sql = "SELECT * FROM ExamResult ORDER BY id DESC";
            return await conn.QueryAsync<ExamResultDto>(sql);
        }

        public async Task Add(ExamResultDto dto)
        {
            using var conn = _db.CreateConnection();
            string sql = @"
INSERT INTO ExamResult (studentName, className, examTitle, subject, marksObtained, totalMarks, grade, teacherComments)
VALUES (@StudentName, @ClassName, @ExamTitle, @Subject, @MarksObtained, @TotalMarks, @Grade, @TeacherComments)";
            await conn.ExecuteAsync(sql, dto);
        }
    }
}
