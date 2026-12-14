using Dapper;
using OnlineDiaryAPI.Data;
using OnlineDiaryAPI.DTOs;

namespace OnlineDiaryAPI.Repositories
{
    public class TeacherReviewRepository
    {
        private readonly SqlConnectionFactory _db;

        public TeacherReviewRepository(SqlConnectionFactory db)
        {
            _db = db;
        }

        public async Task<IEnumerable<TeacherReviewDto>> GetAll()
        {
            using var conn = _db.CreateConnection();
            string sql = "SELECT * FROM TeacherReview ORDER BY id DESC";
            return await conn.QueryAsync<TeacherReviewDto>(sql);
        }

        public async Task Add(TeacherReviewDto dto)
        {
            using var conn = _db.CreateConnection();
            string sql = @"
INSERT INTO TeacherReview (teacherName, parentName, studentName, rating, comment, subject)
VALUES (@TeacherName, @ParentName, @StudentName, @Rating, @Comment, @Subject)";
            await conn.ExecuteAsync(sql, dto);
        }
    }
}
