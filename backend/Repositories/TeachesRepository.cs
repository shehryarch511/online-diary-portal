using Dapper;
using OnlineDiaryAPI.Data;
using OnlineDiaryAPI.DTOs;

namespace OnlineDiaryAPI.Repositories
{
    public class TeachesRepository
    {
        private readonly SqlConnectionFactory _db;

        public TeachesRepository(SqlConnectionFactory db)
        {
            _db = db;
        }

        // GET ALL
        public async Task<IEnumerable<TeachesDto>> GetAll()
        {
            using var conn = _db.CreateConnection();

            string sql = "SELECT * FROM Teaches";

            return await conn.QueryAsync<TeachesDto>(sql);
        }

        // GET BY ID
        public async Task<TeachesDto> GetById(int id)
        {
            using var conn = _db.CreateConnection();

            string sql = "SELECT * FROM Teaches WHERE Id = @id";

            return await conn.QueryFirstOrDefaultAsync<TeachesDto>(sql, new { id });
        }

        public async Task<string?> FindConflictAsync(int? cid, int? sid, int? tid, int? excludeId = null)
        {
            if (!cid.HasValue || !sid.HasValue) return null;
            using var conn = _db.CreateConnection();

            var existing = await conn.QueryFirstOrDefaultAsync<(string Tname, string Cname, string? Section, string Sname)?>(@"
SELECT TOP 1 t.tname AS Tname, c.cname AS Cname, c.section AS Section, s.sname AS Sname
FROM Teaches te
INNER JOIN Teacher t ON te.tid = t.tid
INNER JOIN Class c ON te.cid = c.cid
INNER JOIN Subject s ON te.sid = s.sid
WHERE te.cid = @Cid AND te.sid = @Sid
  AND (@Tid IS NULL OR te.tid <> @Tid)
  AND (@ExcludeId IS NULL OR te.Id <> @ExcludeId)",
                new { Cid = cid.Value, Sid = sid.Value, Tid = tid, ExcludeId = excludeId });

            if (existing.HasValue)
            {
                var clsLabel = string.IsNullOrWhiteSpace(existing.Value.Section)
                    ? existing.Value.Cname
                    : $"{existing.Value.Cname} ({existing.Value.Section})";
                return $"{clsLabel} — {existing.Value.Sname} is already assigned to {existing.Value.Tname}.";
            }

            return null;
        }

        // INSERT
        public async Task Add(TeachesDto dto)
        {
            using var conn = _db.CreateConnection();

            string sql = "INSERT INTO Teaches (cid, tid, sid) VALUES (@Cid, @Tid, @Sid)";

            await conn.ExecuteAsync(sql, dto);
        }

        // UPDATE
        public async Task Update(TeachesDto dto)
        {
            using var conn = _db.CreateConnection();

            string sql = "UPDATE Teaches SET cid = @Cid, tid = @Tid, sid = @Sid WHERE Id = @Id";

            await conn.ExecuteAsync(sql, dto);
        }

        // DELETE
        public async Task Delete(int id)
        {
            using var conn = _db.CreateConnection();

            string sql = "DELETE FROM Teaches WHERE Id = @id";

            await conn.ExecuteAsync(sql, new { id });
        }
    }
}