using Microsoft.AspNetCore.Mvc;
using OnlineDiaryAPI.DTOs;
using OnlineDiaryAPI.Repositories;

namespace OnlineDiaryAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class NurseryPhotoController : ControllerBase
    {
        private readonly NurseryPhotoRepository _repo;

        public NurseryPhotoController(NurseryPhotoRepository repo)
        {
            _repo = repo;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            return Ok(await _repo.GetAll());
        }

        [HttpPost]
        public async Task<IActionResult> Add(NurseryPhotoDto dto)
        {
            await _repo.Add(dto);
            return Ok("Nursery Photo Uploaded");
        }

        [HttpPut("{id}/toggle-chart")]
        public async Task<IActionResult> ToggleChart(int id)
        {
            await _repo.ToggleChart(id);
            return Ok("Chart Status Toggled");
        }
    }
}
