using Dapper;
using OnlineDiaryAPI.Data;
using OnlineDiaryAPI.DTOs;

namespace OnlineDiaryAPI.Repositories
{
    public class NurseryPhotoRepository
    {
        private readonly SqlConnectionFactory _db;

        public NurseryPhotoRepository(SqlConnectionFactory db)
        {
            _db = db;
        }

        public async Task<IEnumerable<NurseryPhotoDto>> GetAll()
        {
            using var conn = _db.CreateConnection();
            string sql = "SELECT * FROM NurseryPhoto ORDER BY id DESC";
            return await conn.QueryAsync<NurseryPhotoDto>(sql);
        }

        public async Task Add(NurseryPhotoDto dto)
        {
            using var conn = _db.CreateConnection();
            string sql = @"
INSERT INTO NurseryPhoto (studentName, className, caption, photoUrl, uploadedBy, includedInChart)
VALUES (@StudentName, @ClassName, @Caption, @PhotoUrl, @UploadedBy, @IncludedInChart)";
            await conn.ExecuteAsync(sql, dto);
        }

        public async Task ToggleChart(int id)
        {
            using var conn = _db.CreateConnection();
            string sql = "UPDATE NurseryPhoto SET includedInChart = ~includedInChart WHERE id = @id";
            await conn.ExecuteAsync(sql, new { id });
        }
    }
}
