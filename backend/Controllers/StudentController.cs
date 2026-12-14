using Microsoft.AspNetCore.Mvc;
using OnlineDiaryAPI.DTOs;
using OnlineDiaryAPI.Repositories;

namespace OnlineDiaryAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class StudentController : ControllerBase
    {
        private readonly StudentRepository _repo;
        private readonly ClassRepository _classRepo;

        public StudentController(StudentRepository repo, ClassRepository classRepo)
        {
            _repo = repo;
            _classRepo = classRepo;
        }

        // GET ALL
        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var result = await _repo.GetAll();
            return Ok(result);
        }

        // GET BY ID
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var result = await _repo.GetById(id);
            return Ok(result);
        }

        // INSERT
        [HttpPost]
        public async Task<IActionResult> Add(StudentDto dto)
        {
            if (dto.Cid.HasValue && dto.Cid.Value > 0)
            {
                var cls = await _classRepo.GetById(dto.Cid.Value);
                if (cls != null && cls.Capacity.HasValue && cls.Capacity.Value > 0)
                {
                    int enrolled = await _classRepo.GetEnrolledStudentCount(dto.Cid.Value);
                    if (enrolled >= cls.Capacity.Value)
                    {
                        var label = string.IsNullOrWhiteSpace(cls.Section) ? cls.Cname : $"{cls.Cname} ({cls.Section})";
                        return BadRequest(new { success = false, message = $"{label} has reached its maximum student capacity ({enrolled}/{cls.Capacity.Value})." });
                    }
                }
            }

            await _repo.Add(dto);
            return Ok("Student Added");
        }

        // UPDATE
        [HttpPut]
        public async Task<IActionResult> Update(StudentDto dto)
        {
            if (dto.Cid.HasValue && dto.Cid.Value > 0)
            {
                var existingStudent = await _repo.GetById(dto.Sid);
                bool isChangingClass = existingStudent == null || existingStudent.Cid != dto.Cid;
                if (isChangingClass)
                {
                    var cls = await _classRepo.GetById(dto.Cid.Value);
                    if (cls != null && cls.Capacity.HasValue && cls.Capacity.Value > 0)
                    {
                        int enrolled = await _classRepo.GetEnrolledStudentCount(dto.Cid.Value);
                        if (enrolled >= cls.Capacity.Value)
                        {
                            var label = string.IsNullOrWhiteSpace(cls.Section) ? cls.Cname : $"{cls.Cname} ({cls.Section})";
                            return BadRequest(new { success = false, message = $"{label} has reached its maximum student capacity ({enrolled}/{cls.Capacity.Value})." });
                        }
                    }
                }
            }

            await _repo.Update(dto);
            return Ok("Student Updated");
        }

        // DELETE
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            await _repo.Delete(id);
            return Ok("Student Deleted");
        }
    }
}