using Microsoft.AspNetCore.Mvc;
using OnlineDiaryAPI.Data;
using OnlineDiaryAPI.DTOs;
using OnlineDiaryAPI.Repositories;
using OnlineDiaryAPI.Utils;

namespace OnlineDiaryAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class TutorController : ControllerBase
    {
        private readonly TutorRepository _repo;
        private readonly SqlConnectionFactory _db;

        public TutorController(TutorRepository repo, SqlConnectionFactory db)
        {
            _repo = repo;
            _db = db;
        }

        // GET all tutors (used by principal to see all, including pending)
        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            return Ok(await _repo.GetAll());
        }

        // GET tutor pool — approved tutors not yet assigned to any parent (available for parents to select)
        [HttpGet("pool")]
        public async Task<IActionResult> GetPool()
        {
            var pool = await _repo.GetPool();
            return Ok(pool);
        }

        // GET tutors assigned to a specific parent
        [HttpGet("by-parent/{parentId}")]
        public async Task<IActionResult> GetByParent(int parentId)
        {
            var tutors = await _repo.GetByParentId(parentId);
            return Ok(tutors);
        }

        // POST — Tutor self signup (status = 'Pending')
        [HttpPost("signup")]
        public async Task<IActionResult> Signup(TutorDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Name) || string.IsNullOrWhiteSpace(dto.Email) || string.IsNullOrWhiteSpace(dto.Password))
                return BadRequest("Name, Email, and Password are required.");

            var pwdErr = await PasswordValidator.ValidateUniqueAsync(_db, dto.Password, dto.Email);
            if (pwdErr != null) return BadRequest(pwdErr);

            try
            {
                dto.ParentId = null;
                dto.Status = "Pending"; // Always pending until Principal approves
                var saved = await _repo.Insert(dto);
                return Ok(saved);
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Database error: {ex.Message}");
            }
        }

        // POST — Principal directly adds tutor to pool (status = 'Approved')
        [HttpPost]
        public async Task<IActionResult> AddTutor(TutorDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Name) || string.IsNullOrWhiteSpace(dto.Email) || string.IsNullOrWhiteSpace(dto.Password))
                return BadRequest("Name, Email, and Password are required.");

            var pwdErr = await PasswordValidator.ValidateUniqueAsync(_db, dto.Password, dto.Email);
            if (pwdErr != null) return BadRequest(pwdErr);

            try
            {
                dto.ParentId = null;
                dto.Status = "Approved"; // Principal directly adds as approved
                var saved = await _repo.Insert(dto);
                return Ok(saved);
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Database error: {ex.Message}");
            }
        }

        // PUT — Principal approves a tutor into the pool
        [HttpPut("{id}/approve")]
        public async Task<IActionResult> Approve(int id)
        {
            var success = await _repo.Approve(id);
            if (!success) return NotFound(new { message = "Tutor not found." });
            return Ok(new { message = "Tutor approved and added to pool." });
        }

        // PUT — Principal rejects a tutor
        [HttpPut("{id}/reject")]
        public async Task<IActionResult> Reject(int id)
        {
            var success = await _repo.Reject(id);
            if (!success) return NotFound(new { message = "Tutor not found." });
            return Ok(new { message = "Tutor application rejected." });
        }

        // PUT — Principal suspends a tutor (soft suspend — stays in DB, can be re-approved anytime)
        [HttpPut("{id}/suspend")]
        public async Task<IActionResult> Suspend(int id)
        {
            var success = await _repo.Suspend(id);
            if (!success) return NotFound(new { message = "Tutor not found." });
            return Ok(new { message = "Tutor suspended. Record kept in database and can be re-approved anytime." });
        }

        // PUT — Parent unassigns a tutor without deleting them from DB
        [HttpPut("{id}/unassign")]
        public async Task<IActionResult> Unassign(int id)
        {
            var success = await _repo.UnassignFromParent(id);
            if (!success) return NotFound(new { message = "Tutor not found." });
            return Ok(new { message = "Tutor unassigned and returned to pool." });
        }

        // POST — Parent selects a tutor from the pool (supports 1 or multiple children)
        [HttpPost("select")]
        public async Task<IActionResult> SelectTutor([FromBody] TutorSelectDto dto)
        {
            try
            {
                var success = await _repo.AssignToParent(dto.TutorId, dto.ParentId, dto.Sid, dto.StudentIds);
                if (!success) return NotFound(new { message = "Tutor not found or already assigned." });
                return Ok(new { message = "Tutor selected successfully." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Database error: {ex.Message}");
            }
        }

        // DELETE — Soft suspend tutor instead of permanently deleting from database
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var suspended = await _repo.Suspend(id);
            if (!suspended) return NotFound(new { message = "Tutor not found." });
            return Ok(new { message = "Tutor suspended (kept in database)." });
        }

        // POST — Tutor login
        [HttpPost("login")]
        public async Task<IActionResult> Login(LoginDto dto)
        {
            var tutor = await _repo.Login(dto.EmailOrName, dto.Password);
            if (tutor == null) return BadRequest("Invalid Tutor Login credentials");
            if (string.Equals(tutor.Status?.Trim(), "Suspended", StringComparison.OrdinalIgnoreCase))
            {
                return BadRequest(new
                {
                    suspended = true,
                    message = "Your tutor account has been suspended by the Principal. Please contact the school administration."
                });
            }
            return Ok(tutor);
        }

        // ==========================================
        // TUTOR INQUIRIES (Parent <-> Tutor Chat/Q&A)
        // ==========================================
        [HttpGet("inquiries")]
        public async Task<IActionResult> GetInquiries([FromQuery] int? tutorId, [FromQuery] int? parentId)
        {
            var list = await _repo.GetInquiries(tutorId, parentId);
            return Ok(list);
        }

        [HttpPost("inquiry")]
        public async Task<IActionResult> CreateInquiry([FromBody] TutorInquiryDto dto)
        {
            if (dto.TutorId <= 0) return BadRequest("Tutor ID is required.");
            var saved = await _repo.AddInquiry(dto);
            return Ok(saved);
        }

        public class InquiryReplyRequest
        {
            public int InquiryId { get; set; }
            public string Reply { get; set; } = string.Empty;
        }

        [HttpPut("inquiry-reply")]
        public async Task<IActionResult> ReplyInquiry([FromBody] InquiryReplyRequest req)
        {
            if (req.InquiryId <= 0 || string.IsNullOrWhiteSpace(req.Reply))
                return BadRequest("InquiryId and Reply are required.");

            var success = await _repo.ReplyInquiry(req.InquiryId, req.Reply);
            if (!success) return NotFound("Inquiry not found.");
            return Ok(new { message = "Reply sent to parent." });
        }
    }
}
