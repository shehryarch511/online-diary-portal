using Microsoft.AspNetCore.Mvc;
using OnlineDiaryAPI.DTOs;
using OnlineDiaryAPI.Repositories;

namespace OnlineDiaryAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class FinanceNoticeController : ControllerBase
    {
        private readonly FinanceNoticeRepository _repo;

        public FinanceNoticeController(FinanceNoticeRepository repo)
        {
            _repo = repo;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            return Ok(await _repo.GetAll());
        }

        [HttpPost]
        public async Task<IActionResult> Add(FinanceNoticeDto dto)
        {
            await _repo.Add(dto);
            return Ok("Finance Notice Created");
        }

        [HttpPut]
        public async Task<IActionResult> Update(FinanceNoticeDto dto)
        {
            var updated = await _repo.Update(dto);
            if (!updated) return NotFound("Finance notice not found");
            return Ok("Finance Notice Updated");
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var deleted = await _repo.Delete(id);
            if (!deleted) return NotFound("Finance notice not found");
            return Ok("Finance Notice Deleted");
        }
    }
}
