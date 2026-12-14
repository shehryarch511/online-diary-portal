using Dapper;
using OnlineDiaryAPI.Data;
using OnlineDiaryAPI.DTOs;

namespace OnlineDiaryAPI.Repositories
{
    public class AuthRepository
    {
        private readonly SqlConnectionFactory _db;

        public AuthRepository(SqlConnectionFactory db)
        {
            _db = db;
        }

        private static string NormalizePhone(string? input)
        {
            if (string.IsNullOrWhiteSpace(input)) return string.Empty;
            return input.Trim().Replace("-", "").Replace(" ", "");
        }

        // STUDENT LOGIN
        public async Task<StudentDto?> StudentLogin(string nameOrEmail, string password)
        {
            using var conn = _db.CreateConnection();

            string sql = "SELECT sid, sname, pid, cid FROM Student WHERE LOWER(LTRIM(RTRIM(ISNULL(sname, '')))) = LOWER(@Query) OR CAST(sid AS VARCHAR) = @Query";

            return await conn.QueryFirstOrDefaultAsync<StudentDto>(sql, new { Query = nameOrEmail?.Trim() ?? "" });
        }

        // TEACHER LOGIN
        public async Task<TeacherDto?> TeacherLogin(string emailOrName, string password)
        {
            using var conn = _db.CreateConnection();
            var q = emailOrName?.Trim() ?? "";
            var phoneQ = NormalizePhone(q);

            string sql = @"
SELECT * FROM Teacher
WHERE (
    LOWER(LTRIM(RTRIM(ISNULL(email, '')))) = LOWER(@Query)
    OR LOWER(LTRIM(RTRIM(ISNULL(tname, '')))) = LOWER(@Query)
    OR REPLACE(REPLACE(LTRIM(RTRIM(ISNULL(phoneno, ''))), '-', ''), ' ', '') = @PhoneQuery
)
AND LTRIM(RTRIM(ISNULL(password, ''))) = @Password";

            return await conn.QueryFirstOrDefaultAsync<TeacherDto>(sql, new { Query = q, PhoneQuery = phoneQ, Password = password?.Trim() ?? "" });
        }

        // PARENT LOGIN
        public async Task<ParentDto?> ParentLogin(string emailOrName, string password)
        {
            using var conn = _db.CreateConnection();
            var q = emailOrName?.Trim() ?? "";
            var phoneQ = NormalizePhone(q);

            string sql = @"
SELECT * FROM Parent
WHERE (
    LOWER(LTRIM(RTRIM(ISNULL(email, '')))) = LOWER(@Query)
    OR LOWER(LTRIM(RTRIM(ISNULL(pname, '')))) = LOWER(@Query)
    OR REPLACE(REPLACE(LTRIM(RTRIM(ISNULL(phoneno, ''))), '-', ''), ' ', '') = @PhoneQuery
)
AND LTRIM(RTRIM(ISNULL(password, ''))) = @Password";

            return await conn.QueryFirstOrDefaultAsync<ParentDto>(sql, new { Query = q, PhoneQuery = phoneQ, Password = password?.Trim() ?? "" });
        }

        // PRINCIPAL LOGIN
        public async Task<PrincipalDto?> PrincipalLogin(string emailOrName, string password)
        {
            using var conn = _db.CreateConnection();
            var q = emailOrName?.Trim() ?? "";

            string sql = @"
SELECT * FROM Principal
WHERE (
    LOWER(LTRIM(RTRIM(ISNULL(email, '')))) = LOWER(@Query)
    OR LOWER(LTRIM(RTRIM(ISNULL(pname, '')))) = LOWER(@Query)
)
AND LTRIM(RTRIM(ISNULL(password, ''))) = @Password";

            return await conn.QueryFirstOrDefaultAsync<PrincipalDto>(sql, new { Query = q, Password = password?.Trim() ?? "" });
        }

        /// <summary>
        /// Checks which role tables contain an account matching the given email, name, or phone.
        /// Used to provide clear feedback when a user selects the wrong role or enters a wrong password.
        /// </summary>
        public async Task<List<string>> FindRolesForIdentifierAsync(string? emailOrName)
        {
            var roles = new List<string>();
            var q = emailOrName?.Trim() ?? "";
            if (string.IsNullOrWhiteSpace(q)) return roles;

            var phoneQ = NormalizePhone(q);
            using var conn = _db.CreateConnection();

            int parentCount = await conn.ExecuteScalarAsync<int>(@"
SELECT COUNT(1) FROM Parent
WHERE LOWER(LTRIM(RTRIM(ISNULL(email, '')))) = LOWER(@Query)
   OR LOWER(LTRIM(RTRIM(ISNULL(pname, '')))) = LOWER(@Query)
   OR (LEN(@PhoneQuery) >= 7 AND REPLACE(REPLACE(LTRIM(RTRIM(ISNULL(phoneno, ''))), '-', ''), ' ', '') = @PhoneQuery)",
                new { Query = q, PhoneQuery = phoneQ });
            if (parentCount > 0) roles.Add("parent");

            int teacherCount = await conn.ExecuteScalarAsync<int>(@"
SELECT COUNT(1) FROM Teacher
WHERE LOWER(LTRIM(RTRIM(ISNULL(email, '')))) = LOWER(@Query)
   OR LOWER(LTRIM(RTRIM(ISNULL(tname, '')))) = LOWER(@Query)
   OR (LEN(@PhoneQuery) >= 7 AND REPLACE(REPLACE(LTRIM(RTRIM(ISNULL(phoneno, ''))), '-', ''), ' ', '') = @PhoneQuery)",
                new { Query = q, PhoneQuery = phoneQ });
            if (teacherCount > 0) roles.Add("teacher");

            int principalCount = await conn.ExecuteScalarAsync<int>(@"
SELECT COUNT(1) FROM Principal
WHERE LOWER(LTRIM(RTRIM(ISNULL(email, '')))) = LOWER(@Query)
   OR LOWER(LTRIM(RTRIM(ISNULL(pname, '')))) = LOWER(@Query)",
                new { Query = q });
            if (principalCount > 0) roles.Add("principal");

            int tutorCount = await conn.ExecuteScalarAsync<int>(@"
SELECT COUNT(1) FROM Tutor
WHERE LOWER(LTRIM(RTRIM(ISNULL(email, '')))) = LOWER(@Query)
   OR LOWER(LTRIM(RTRIM(ISNULL(name, '')))) = LOWER(@Query)
   OR (LEN(@PhoneQuery) >= 7 AND REPLACE(REPLACE(LTRIM(RTRIM(ISNULL(phoneno, ''))), '-', ''), ' ', '') = @PhoneQuery)",
                new { Query = q, PhoneQuery = phoneQ });
            if (tutorCount > 0) roles.Add("tutor");

            return roles;
        }

        // TEACHER SIGNUP
        public async Task<TeacherDto?> TeacherSignup(string name, string email, string phone, string password)
        {
            using var conn = _db.CreateConnection();

            string sql = "INSERT INTO Teacher (tname, email, phoneno, password) VALUES (@Name, @Email, @Phone, @Password)";

            await conn.ExecuteAsync(sql, new { Name = name.Trim(), Email = email.Trim(), Phone = phone?.Trim() ?? "", Password = password.Trim() });

            return await TeacherLogin(email, password);
        }

        // STUDENT SIGNUP
        public async Task<StudentDto?> StudentSignup(string name, string email, string password)
        {
            using var conn = _db.CreateConnection();

            string sql = "INSERT INTO Student (sname) VALUES (@Name)";

            await conn.ExecuteAsync(sql, new { Name = name.Trim() });

            return await StudentLogin(name, "");
        }

        // PRINCIPAL SIGNUP
        public async Task<PrincipalDto?> PrincipalSignup(string name, string email, string password)
        {
            using var conn = _db.CreateConnection();

            // Check if a principal already exists
            var existingPrincipal = await conn.QueryFirstOrDefaultAsync<PrincipalDto>("SELECT TOP 1 * FROM Principal");
            if (existingPrincipal != null)
            {
                throw new InvalidOperationException("A Principal account already exists. Only one Principal is allowed.");
            }

            string sql = "INSERT INTO Principal (pname, email, password) VALUES (@Name, @Email, @Password)";

            await conn.ExecuteAsync(sql, new { Name = name.Trim(), Email = email.Trim(), Password = password.Trim() });

            return await PrincipalLogin(email, password);
        }

        // PARENT SIGNUP
        public async Task<ParentDto?> ParentSignup(string name, string email, string phone, string password)
        {
            using var conn = _db.CreateConnection();

            var existing = await conn.QueryFirstOrDefaultAsync<ParentDto>(
                "SELECT TOP 1 * FROM Parent WHERE LOWER(LTRIM(RTRIM(ISNULL(email, '')))) = LOWER(LTRIM(RTRIM(@Email)))",
                new { Email = email });
            if (existing != null)
            {
                throw new InvalidOperationException($"A Parent account with email '{email.Trim()}' already exists.");
            }

            string sql = "INSERT INTO Parent (pname, email, phoneno, password) VALUES (@Name, @Email, @Phone, @Password)";

            await conn.ExecuteAsync(sql, new { Name = name.Trim(), Email = email.Trim(), Phone = phone?.Trim() ?? "", Password = password.Trim() });

            return await ParentLogin(email, password);
        }
    }
}