using Microsoft.AspNetCore.Mvc;
using OnlineDiaryAPI.DTOs;
using OnlineDiaryAPI.Repositories;

namespace OnlineDiaryAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ClassController : ControllerBase
    {
        private readonly ClassRepository _repo;

        public ClassController(ClassRepository repo)
        {
            _repo = repo;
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
        public async Task<IActionResult> Add(ClassDto dto)
        {
            var err = await _repo.ValidateClassAsync(dto, excludeCid: null);
            if (err != null)
                return BadRequest(new { success = false, message = err });

            int newCid = await _repo.Add(dto);
            return Ok(new { success = true, message = "Class created successfully!", cid = newCid });
        }

        [HttpPut]
        public async Task<IActionResult> Update(ClassDto dto)
        {
            var err = await _repo.ValidateClassAsync(dto, excludeCid: dto.Cid);
            if (err != null)
                return BadRequest(new { success = false, message = err });

            await _repo.Update(dto);
            return Ok(new { success = true, message = "Class updated successfully!" });
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            int enrolled = await _repo.GetEnrolledStudentCount(id);
            if (enrolled > 0)
            {
                return BadRequest(new { success = false, message = $"Cannot delete this class because {enrolled} student(s) are currently enrolled in it. Please reassign or remove those students first." });
            }

            await _repo.Delete(id);
            return Ok(new { success = true, message = "Class deleted successfully!" });
        }
    }
}