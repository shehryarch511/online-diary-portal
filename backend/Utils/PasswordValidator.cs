using Dapper;
using OnlineDiaryAPI.Data;

namespace OnlineDiaryAPI.Utils
{
    public static class PasswordValidator
    {
        public static bool Validate(string? password, out string errorMessage)
        {
            if (string.IsNullOrWhiteSpace(password))
            {
                errorMessage = "Password is required (minimum 8 characters with alphabet, digit, and special character).";
                return false;
            }

            if (password.Length < 8)
            {
                errorMessage = "Password must be at least 8 characters long.";
                return false;
            }

            if (!password.Any(char.IsLetter))
            {
                errorMessage = "Password must contain at least 1 alphabet letter (A-Z or a-z).";
                return false;
            }

            if (!password.Any(char.IsDigit))
            {
                errorMessage = "Password must contain at least 1 digit (0-9).";
                return false;
            }

            if (!password.Any(c => !char.IsLetterOrDigit(c) && !char.IsWhiteSpace(c)))
            {
                errorMessage = "Password must contain at least 1 special character (e.g. @, #, $, !, %, &).";
                return false;
            }

            errorMessage = string.Empty;
            return true;
        }

        public static async Task<string?> ValidateUniqueAsync(SqlConnectionFactory db, string? password, string? currentEmail = null)
        {
            if (!Validate(password, out var formatErr))
                return formatErr;

            using var conn = db.CreateConnection();
            string sql = @"
SELECT COUNT(1) FROM (
    SELECT email, password FROM Principal
    UNION ALL
    SELECT email, password FROM Teacher
    UNION ALL
    SELECT email, password FROM Parent
    UNION ALL
    SELECT email, password FROM Tutor
) AS AllUsers
WHERE password = @Password
  AND (@Email IS NULL OR LOWER(LTRIM(RTRIM(ISNULL(email, '')))) <> LOWER(LTRIM(RTRIM(@Email))))";

            int count = await conn.ExecuteScalarAsync<int>(sql, new
            {
                Password = password!.Trim(),
                Email = string.IsNullOrWhiteSpace(currentEmail) ? null : currentEmail.Trim()
            });

            if (count > 0)
            {
                return "This password is already in use by another account. Please choose a unique password.";
            }

            return null;
        }
    }
}
