using Microsoft.AspNetCore.Mvc;
using OnlineDiaryAPI.Data;
using OnlineDiaryAPI.DTOs;
using OnlineDiaryAPI.Repositories;
using OnlineDiaryAPI.Utils;

namespace OnlineDiaryAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly AuthRepository _repo;
        private readonly TutorRepository _tutorRepo;
        private readonly SqlConnectionFactory _db;

        public AuthController(AuthRepository repo, TutorRepository tutorRepo, SqlConnectionFactory db)
        {
            _repo = repo;
            _tutorRepo = tutorRepo;
            _db = db;
        }

        private async Task<IActionResult> BuildLoginErrorAsync(string expectedRole, string? identifier)
        {
            static string Label(string role) => role switch
            {
                "principal" => "Principal",
                "teacher" => "Teacher",
                "parent" => "Parent",
                "tutor" => "Tutor",
                _ => role
            };

            var matchedRoles = await _repo.FindRolesForIdentifierAsync(identifier);
            if (matchedRoles.Contains(expectedRole, StringComparer.OrdinalIgnoreCase))
            {
                return BadRequest(new
                {
                    message = $"Incorrect password for this {Label(expectedRole)} account. Please check your password and try again."
                });
            }

            if (matchedRoles.Count > 0)
            {
                var actualRole = matchedRoles[0];
                return BadRequest(new
                {
                    message = $"This account ({identifier?.Trim()}) is registered as a {Label(actualRole)}, not a {Label(expectedRole)}. Please select the '{Label(actualRole)}' role to sign in.",
                    suggestedRole = actualRole
                });
            }

            return BadRequest(new
            {
                message = $"No {Label(expectedRole)} account found with '{identifier?.Trim()}'. Please check your email/phone or contact the Principal."
            });
        }

        [HttpPost("student-login")]
        public async Task<IActionResult> StudentLogin(LoginDto dto)
        {
            var result = await _repo.StudentLogin(dto.EmailOrName, dto.Password);
            if (result == null) return BadRequest(new { message = "Student account not found." });
            return Ok(result);
        }

        [HttpPost("teacher-login")]
        public async Task<IActionResult> TeacherLogin(LoginDto dto)
        {
            var result = await _repo.TeacherLogin(dto.EmailOrName, dto.Password);
            if (result == null) return await BuildLoginErrorAsync("teacher", dto.EmailOrName);
            return Ok(result);
        }

        [HttpPost("teacher-signup")]
        public async Task<IActionResult> TeacherSignup(TeacherSignupDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Name) || string.IsNullOrWhiteSpace(dto.Email) || string.IsNullOrWhiteSpace(dto.Password))
                return BadRequest("Name, Email, and Password are required");

            var pwdErr = await PasswordValidator.ValidateUniqueAsync(_db, dto.Password, dto.Email);
            if (pwdErr != null) return BadRequest(pwdErr);

            var result = await _repo.TeacherSignup(dto.Name, dto.Email, dto.Phone ?? "", dto.Password);
            if (result == null) return BadRequest("Signup failed");
            return Ok(result);
        }

        [HttpPost("parent-login")]
        public async Task<IActionResult> ParentLogin(LoginDto dto)
        {
            var result = await _repo.ParentLogin(dto.EmailOrName, dto.Password);
            if (result == null) return await BuildLoginErrorAsync("parent", dto.EmailOrName);
            return Ok(result);
        }

        [HttpPost("student-signup")]
        public async Task<IActionResult> StudentSignup(TeacherSignupDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Name) || string.IsNullOrWhiteSpace(dto.Email) || string.IsNullOrWhiteSpace(dto.Password))
                return BadRequest("Name, Email, and Password are required");

            var result = await _repo.StudentSignup(dto.Name, dto.Email, dto.Password);
            if (result == null) return BadRequest("Signup failed");
            return Ok(result);
        }

        [HttpPost("principal-login")]
        public async Task<IActionResult> PrincipalLogin(LoginDto dto)
        {
            var result = await _repo.PrincipalLogin(dto.EmailOrName, dto.Password);
            if (result == null) return await BuildLoginErrorAsync("principal", dto.EmailOrName);
            return Ok(result);
        }

        [HttpPost("principal-signup")]
        public async Task<IActionResult> PrincipalSignup(TeacherSignupDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Name) || string.IsNullOrWhiteSpace(dto.Email) || string.IsNullOrWhiteSpace(dto.Password))
                return BadRequest("Name, Email, and Password are required");

            var pwdErr = await PasswordValidator.ValidateUniqueAsync(_db, dto.Password, dto.Email);
            if (pwdErr != null) return BadRequest(pwdErr);

            try
            {
                var result = await _repo.PrincipalSignup(dto.Name, dto.Email, dto.Password);
                if (result == null) return BadRequest("Signup failed");
                return Ok(result);
            }
            catch (InvalidOperationException ex) { return BadRequest(ex.Message); }
            catch (Exception) { return BadRequest("An unexpected error occurred during signup."); }
        }

        [HttpPost("parent-signup")]
        public async Task<IActionResult> ParentSignup(TeacherSignupDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Name) || string.IsNullOrWhiteSpace(dto.Email) || string.IsNullOrWhiteSpace(dto.Password))
                return BadRequest("Name, Email, and Password are required");

            var pwdErr = await PasswordValidator.ValidateUniqueAsync(_db, dto.Password, dto.Email);
            if (pwdErr != null) return BadRequest(pwdErr);

            try
            {
                var result = await _repo.ParentSignup(dto.Name, dto.Email, dto.Phone ?? "", dto.Password);
                if (result == null) return BadRequest("Signup failed");
                return Ok(result);
            }
            catch (InvalidOperationException ex) { return BadRequest(ex.Message); }
            catch (Exception ex) { return StatusCode(500, $"Signup failed: {ex.Message}"); }
        }

        /// <summary>
        /// Tutor self signup - registered with status Pending until Principal approves
        /// </summary>
        [HttpPost("tutor-signup")]
        public async Task<IActionResult> TutorSignup(TutorDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Name) || string.IsNullOrWhiteSpace(dto.Email) || string.IsNullOrWhiteSpace(dto.Password))
                return BadRequest("Name, Email, and Password are required");

            var pwdErr = await PasswordValidator.ValidateUniqueAsync(_db, dto.Password, dto.Email);
            if (pwdErr != null) return BadRequest(pwdErr);

            try
            {
                dto.Status = "Pending";
                dto.ParentId = null;
                var result = await _tutorRepo.Insert(dto);
                return Ok(result);
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Signup failed: {ex.Message}");
            }
        }

        /// <summary>
        /// Tutor login
        /// </summary>
        [HttpPost("tutor-login")]
        public async Task<IActionResult> TutorLogin(LoginDto dto)
        {
            var result = await _tutorRepo.Login(dto.EmailOrName, dto.Password);
            if (result == null) return await BuildLoginErrorAsync("tutor", dto.EmailOrName);
            if (string.Equals(result.Status?.Trim(), "Suspended", StringComparison.OrdinalIgnoreCase))
            {
                return BadRequest(new
                {
                    suspended = true,
                    message = "Your tutor account has been suspended by the Principal. Please contact the school administration."
                });
            }
            return Ok(result);
        }
    }
}