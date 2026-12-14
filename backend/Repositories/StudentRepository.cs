using Dapper;
using OnlineDiaryAPI.Data;
using OnlineDiaryAPI.DTOs;

namespace OnlineDiaryAPI.Repositories
{
    public class StudentRepository
    {
        private readonly SqlConnectionFactory _db;

        public StudentRepository(SqlConnectionFactory db)
        {
            _db = db;
        }

        // GET ALL
        public async Task<IEnumerable<StudentDto>> GetAll()
        {
            using var conn = _db.CreateConnection();

            var sql = "SELECT sid, sname, pid, cid FROM Student";

            return await conn.QueryAsync<StudentDto>(sql);
        }

        // GET BY ID
        public async Task<StudentDto> GetById(int id)
        {
            using var conn = _db.CreateConnection();

            var sql = "SELECT sid, sname, pid, cid FROM Student WHERE sid = @id";

            return await conn.QueryFirstOrDefaultAsync<StudentDto>(sql, new { id });
        }

        // INSERT
        public async Task<int> Add(StudentDto s)
        {
            using var conn = _db.CreateConnection();

            var sql = @"
INSERT INTO Student (sname, pid, cid)
VALUES (@Sname, @Pid, @Cid);
SELECT CAST(SCOPE_IDENTITY() as int);";

            int newSid = await conn.QuerySingleAsync<int>(sql, s);

            if (s.Pid.HasValue && s.Pid.Value > 0)
            {
                await conn.ExecuteAsync(
                    "UPDATE Parent SET sid = @Sid WHERE pid = @Pid AND sid IS NULL",
                    new { Sid = newSid, Pid = s.Pid.Value });
            }

            return newSid;
        }

        // UPDATE
        public async Task<int> Update(StudentDto s)
        {
            using var conn = _db.CreateConnection();

            var sql = @"
UPDATE Student
SET sname = @Sname,
    pid = @Pid,
    cid = @Cid
WHERE sid = @Sid";

            int rows = await conn.ExecuteAsync(sql, s);

            if (s.Pid.HasValue && s.Pid.Value > 0)
            {
                await conn.ExecuteAsync(
                    "UPDATE Parent SET sid = @Sid WHERE pid = @Pid AND sid IS NULL",
                    new { Sid = s.Sid, Pid = s.Pid.Value });
            }

            return rows;
        }

        // DELETE
        public async Task<int> Delete(int id)
        {
            using var conn = _db.CreateConnection();

            await conn.ExecuteAsync("UPDATE Parent SET sid = NULL WHERE sid = @id", new { id });
            await conn.ExecuteAsync("DELETE FROM Note WHERE sid = @id", new { id });

            var sql = "DELETE FROM Student WHERE sid = @id";

            return await conn.ExecuteAsync(sql, new { id });
        }
    }
}