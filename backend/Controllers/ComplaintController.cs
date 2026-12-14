using Microsoft.AspNetCore.Mvc;
using OnlineDiaryAPI.DTOs;
using OnlineDiaryAPI.Repositories;

namespace OnlineDiaryAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ComplaintController : ControllerBase
    {
        private readonly ComplaintRepository _repo;

        public ComplaintController(ComplaintRepository repo)
        {
            _repo = repo;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var result = await _repo.GetAll();
            return Ok(result);
        }

        [HttpPost]
        public async Task<IActionResult> Add(ComplaintDto dto)
        {
            await _repo.Add(dto);
            return Ok("Complaint Filed");
        }

        [HttpPut("{id}/status")]
        public async Task<IActionResult> UpdateStatus(int id, [FromBody] string status)
        {
            await _repo.UpdateStatus(id, status);
            return Ok(new { message = $"Complaint status updated to {status}" });
        }
    }
}
