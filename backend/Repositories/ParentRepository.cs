using Dapper;
using OnlineDiaryAPI.Data;
using OnlineDiaryAPI.DTOs;

namespace OnlineDiaryAPI.Repositories
{
    public class ParentRepository
    {
        private readonly SqlConnectionFactory _db;
        private static bool _schemaChecked = false;

        public ParentRepository(SqlConnectionFactory db)
        {
            _db = db;
        }

        private async Task EnsureSchemaAsync(System.Data.IDbConnection conn)
        {
            if (_schemaChecked) return;
            try
            {
                string sql = @"
IF EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_NAME = 'Parent' AND COLUMN_NAME = 'phoneno' AND CHARACTER_MAXIMUM_LENGTH < 50
)
BEGIN
    ALTER TABLE Parent ALTER COLUMN phoneno VARCHAR(50) NULL;
END";
                await conn.ExecuteAsync(sql);
                _schemaChecked = true;
            }
            catch { }
        }

        public async Task<IEnumerable<ParentDto>> GetAll()
        {
            using var conn = _db.CreateConnection();
            return await conn.QueryAsync<ParentDto>("SELECT * FROM Parent");
        }

        public async Task<ParentDto?> GetById(int id)
        {
            using var conn = _db.CreateConnection();
            return await conn.QueryFirstOrDefaultAsync<ParentDto>(
                "SELECT * FROM Parent WHERE pid = @id", new { id });
        }

        public async Task<ParentDto?> GetByEmail(string email)
        {
            using var conn = _db.CreateConnection();
            return await conn.QueryFirstOrDefaultAsync<ParentDto>(
                "SELECT TOP 1 * FROM Parent WHERE LOWER(LTRIM(RTRIM(ISNULL(email, '')))) = LOWER(LTRIM(RTRIM(@email)))",
                new { email });
        }

        public async Task<int> Add(ParentDto dto)
        {
            using var conn = _db.CreateConnection();
            await EnsureSchemaAsync(conn);

            string sql = @"
INSERT INTO Parent (pname, email, phoneno, password, sid) 
VALUES (@Pname, @Email, @Phoneno, @Password, @Sid);
SELECT CAST(SCOPE_IDENTITY() as int);";

            int newPid = await conn.QuerySingleAsync<int>(sql, dto);

            if (dto.Sid.HasValue && dto.Sid.Value > 0)
            {
                await conn.ExecuteAsync(
                    "UPDATE Student SET pid = @Pid WHERE sid = @Sid",
                    new { Pid = newPid, Sid = dto.Sid.Value });
            }

            return newPid;
        }

        public async Task Update(ParentDto dto)
        {
            using var conn = _db.CreateConnection();
            await EnsureSchemaAsync(conn);

            string sql = @"
UPDATE Parent 
SET pname = @Pname, 
    email = @Email, 
    phoneno = @Phoneno, 
    password = ISNULL(NULLIF(@Password, ''), password),
    sid = COALESCE(@Sid, sid)
WHERE pid = @Pid";

            await conn.ExecuteAsync(sql, dto);

            if (dto.Sid.HasValue && dto.Sid.Value > 0)
            {
                await conn.ExecuteAsync(
                    "UPDATE Student SET pid = @Pid WHERE sid = @Sid",
                    new { Pid = dto.Pid, Sid = dto.Sid.Value });
            }
        }

        public async Task Delete(int id)
        {
            using var conn = _db.CreateConnection();
            await conn.ExecuteAsync("UPDATE Student SET pid = NULL WHERE pid = @id", new { id });
            try
            {
                await conn.ExecuteAsync("UPDATE Tutor SET parentId = NULL, sid = NULL, studentIds = NULL WHERE parentId = @id", new { id });
            }
            catch { }
            await conn.ExecuteAsync("DELETE FROM Parent WHERE pid = @id", new { id });
        }
    }
}