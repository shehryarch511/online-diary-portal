using Microsoft.AspNetCore.Mvc;
using OnlineDiaryAPI.Data;
using OnlineDiaryAPI.DTOs;
using OnlineDiaryAPI.Repositories;
using OnlineDiaryAPI.Utils;

namespace OnlineDiaryAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class TeacherController : ControllerBase
    {
        private readonly TeacherRepository _repo;
        private readonly SqlConnectionFactory _db;

        public TeacherController(TeacherRepository repo, SqlConnectionFactory db)
        {
            _repo = repo;
            _db = db;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            return Ok(await _repo.GetAll());
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            return Ok(await _repo.GetById(id));
        }

        [HttpPost]
        public async Task<IActionResult> Add(TeacherDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Tname) || string.IsNullOrWhiteSpace(dto.Email))
            {
                return BadRequest("Teacher name and email are required.");
            }

            var pwdErr = await PasswordValidator.ValidateUniqueAsync(_db, dto.Password, dto.Email);
            if (pwdErr != null)
            {
                return BadRequest(pwdErr);
            }

            dto.Email = dto.Email.Trim();
            dto.Tname = dto.Tname.Trim();

            var existing = await _repo.GetByEmail(dto.Email);
            if (existing != null)
            {
                return BadRequest($"A teacher with email '{dto.Email}' already exists in the system.");
            }

            if (string.Equals(dto.TeacherType, "ClassTeacher", StringComparison.OrdinalIgnoreCase))
            {
                if (!dto.Cid.HasValue || dto.Cid.Value <= 0)
                {
                    return BadRequest("A Class Teacher must be assigned to a specific class.");
                }

                if (!dto.AllowReassign)
                {
                    var existingClassTeacher = await _repo.GetClassTeacherByCid(dto.Cid.Value);
                    if (existingClassTeacher != null)
                    {
                        return BadRequest($"This class already has a Class Teacher assigned: '{existingClassTeacher.Tname}'. Each class can only have ONE Class Teacher.");
                    }
                }
            }

            if (!dto.AllowReassign)
            {
                var conflictErr = await _repo.ValidateClassSubjectConflictsAsync(dto, excludeTid: null);
                if (conflictErr != null)
                {
                    return BadRequest(conflictErr);
                }
            }

            int newTid = await _repo.Add(dto);
            return Ok(new { message = "Teacher Added successfully", tid = newTid });
        }

        [HttpPut]
        public async Task<IActionResult> Update(TeacherDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Tname) || string.IsNullOrWhiteSpace(dto.Email))
            {
                return BadRequest("Teacher name and email are required.");
            }

            if (!string.IsNullOrWhiteSpace(dto.Password))
            {
                var pwdErr = await PasswordValidator.ValidateUniqueAsync(_db, dto.Password, dto.Email);
                if (pwdErr != null) return BadRequest(pwdErr);
            }

            dto.Email = dto.Email.Trim();
            dto.Tname = dto.Tname.Trim();

            var existing = await _repo.GetByEmail(dto.Email);
            if (existing != null && existing.Tid != dto.Tid)
            {
                return BadRequest($"Another teacher with email '{dto.Email}' already exists.");
            }

            if (string.Equals(dto.TeacherType, "ClassTeacher", StringComparison.OrdinalIgnoreCase))
            {
                if (!dto.Cid.HasValue || dto.Cid.Value <= 0)
                {
                    return BadRequest("A Class Teacher must be assigned to a specific class.");
                }

                if (!dto.AllowReassign)
                {
                    var existingClassTeacher = await _repo.GetClassTeacherByCid(dto.Cid.Value);
                    if (existingClassTeacher != null && existingClassTeacher.Tid != dto.Tid)
                    {
                        return BadRequest($"This class already has a Class Teacher assigned: '{existingClassTeacher.Tname}'. Each class can only have ONE Class Teacher.");
                    }
                }
            }

            if (!dto.AllowReassign && (dto.Assignments != null || dto.ClassIds != null || string.Equals(dto.TeacherType, "ClassTeacher", StringComparison.OrdinalIgnoreCase)))
            {
                var conflictErr = await _repo.ValidateClassSubjectConflictsAsync(dto, excludeTid: dto.Tid);
                if (conflictErr != null)
                {
                    return BadRequest(conflictErr);
                }
            }

            await _repo.Update(dto);
            return Ok(new { message = "Teacher Updated successfully" });
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            await _repo.Delete(id);
            return Ok(new { message = "Teacher Deleted" });
        }
    }
}