using Dapper;
using OnlineDiaryAPI.Data;
using OnlineDiaryAPI.DTOs;

namespace OnlineDiaryAPI.Repositories
{
    public class NoteRepository
    {
        private readonly SqlConnectionFactory _db;

        public NoteRepository(SqlConnectionFactory db)
        {
            _db = db;
        }

        // GET ALL
        public async Task<IEnumerable<NoteDto>> GetAll()
        {
            using var conn = _db.CreateConnection();

            string sql = "SELECT * FROM Note";

            return await conn.QueryAsync<NoteDto>(sql);
        }

        // GET BY ID
        public async Task<NoteDto> GetById(int id)
        {
            using var conn = _db.CreateConnection();

            string sql = "SELECT * FROM Note WHERE Id = @id";

            return await conn.QueryFirstOrDefaultAsync<NoteDto>(sql, new { id });
        }

        // INSERT
        public async Task Add(NoteDto dto)
        {
            using var conn = _db.CreateConnection();

            string sql = "INSERT INTO Note (tid, sid, did) VALUES (@Tid, @Sid, @Did)";

            await conn.ExecuteAsync(sql, dto);
        }

        // UPDATE
        public async Task Update(NoteDto dto)
        {
            using var conn = _db.CreateConnection();

            string sql = "UPDATE Note SET tid = @Tid, sid = @Sid, did = @Did WHERE Id = @Id";

            await conn.ExecuteAsync(sql, dto);
        }

        // DELETE
        public async Task Delete(int id)
        {
            using var conn = _db.CreateConnection();

            string sql = "DELETE FROM Note WHERE Id = @id";

            await conn.ExecuteAsync(sql, new { id });
        }
    }
}