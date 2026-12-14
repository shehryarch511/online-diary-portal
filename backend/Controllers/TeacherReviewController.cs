using Microsoft.AspNetCore.Mvc;
using OnlineDiaryAPI.DTOs;
using OnlineDiaryAPI.Repositories;

namespace OnlineDiaryAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class TeacherReviewController : ControllerBase
    {
        private readonly TeacherReviewRepository _repo;

        public TeacherReviewController(TeacherReviewRepository repo)
        {
            _repo = repo;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            return Ok(await _repo.GetAll());
        }

        [HttpPost]
        public async Task<IActionResult> Add(TeacherReviewDto dto)
        {
            await _repo.Add(dto);
            return Ok("Teacher Review Submitted");
        }
    }
}
