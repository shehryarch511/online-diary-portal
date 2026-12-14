using Microsoft.AspNetCore.Mvc;
using OnlineDiaryAPI.Data;
using OnlineDiaryAPI.DTOs;
using OnlineDiaryAPI.Repositories;
using OnlineDiaryAPI.Utils;

namespace OnlineDiaryAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ParentController : ControllerBase
    {
        private readonly ParentRepository _repo;
        private readonly SqlConnectionFactory _db;

        public ParentController(ParentRepository repo, SqlConnectionFactory db)
        {
            _repo = repo;
            _db = db;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll() => Ok(await _repo.GetAll());

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id) => Ok(await _repo.GetById(id));

        [HttpPost]
        public async Task<IActionResult> Add(ParentDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Pname))
            {
                return BadRequest(new { success = false, message = "Parent name is required." });
            }

            dto.Pname = dto.Pname.Trim();
            dto.Phoneno = dto.Phoneno?.Trim();
            dto.Password = dto.Password?.Trim();

            if (!string.IsNullOrWhiteSpace(dto.Email))
            {
                dto.Email = dto.Email.Trim();
                var existing = await _repo.GetByEmail(dto.Email);
                if (existing != null)
                {
                    return BadRequest(new { success = false, message = $"A parent with email '{dto.Email}' already exists. Please select Existing Parent instead." });
                }
            }

            var pwdErr = await PasswordValidator.ValidateUniqueAsync(_db, dto.Password, dto.Email);
            if (pwdErr != null)
            {
                return BadRequest(new { success = false, message = pwdErr });
            }

            try
            {
                int pid = await _repo.Add(dto);
                return Ok(new { success = true, message = "Parent Added", pid = pid });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpPut]
        public async Task<IActionResult> Update(ParentDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Pname))
            {
                return BadRequest(new { success = false, message = "Parent name is required." });
            }

            dto.Pname = dto.Pname.Trim();
            dto.Phoneno = dto.Phoneno?.Trim();
            dto.Password = dto.Password?.Trim();

            var existingById = await _repo.GetById(dto.Pid);
            if (existingById == null)
            {
                return NotFound(new { success = false, message = "Parent account not found." });
            }

            if (!string.IsNullOrWhiteSpace(dto.Email))
            {
                dto.Email = dto.Email.Trim();
                var existing = await _repo.GetByEmail(dto.Email);
                if (existing != null && existing.Pid != dto.Pid)
                {
                    return BadRequest(new { success = false, message = $"Another parent with email '{dto.Email}' already exists." });
                }
            }

            if (!string.IsNullOrWhiteSpace(dto.Password))
            {
                var emailForExclusion = !string.IsNullOrWhiteSpace(existingById.Email) ? existingById.Email : dto.Email;
                var pwdErr = await PasswordValidator.ValidateUniqueAsync(_db, dto.Password, emailForExclusion);
                if (pwdErr != null) return BadRequest(new { success = false, message = pwdErr });
            }

            try
            {
                await _repo.Update(dto);
                return Ok(new { success = true, message = "Parent Updated" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            try
            {
                await _repo.Delete(id);
                return Ok(new { success = true, message = "Parent Deleted" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { success = false, message = ex.Message });
            }
        }
    }
}