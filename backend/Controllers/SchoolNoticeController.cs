using Microsoft.AspNetCore.Mvc;
using OnlineDiaryAPI.DTOs;
using OnlineDiaryAPI.Repositories;

namespace OnlineDiaryAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class SchoolNoticeController : ControllerBase
    {
        private readonly SchoolNoticeRepository _repo;

        public SchoolNoticeController(SchoolNoticeRepository repo)
        {
            _repo = repo;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            return Ok(await _repo.GetAll());
        }

        [HttpPost]
        public async Task<IActionResult> Add(SchoolNoticeDto dto)
        {
            await _repo.Add(dto);
            return Ok("School Notice Broadcasted");
        }

        [HttpPut("{id}/status")]
        public async Task<IActionResult> UpdateStatus(int id, [FromBody] string status)
        {
            await _repo.UpdateStatus(id, status);
            return Ok(new { message = $"Status updated to {status}" });
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            await _repo.Delete(id);
            return Ok(new { message = "Notice deleted successfully" });
        }

        [HttpDelete("all")]
        public async Task<IActionResult> DeleteAll()
        {
            int count = await _repo.DeleteAll();
            return Ok(new { message = "All notices deleted", deleted = count });
        }
    }
}
