using Microsoft.AspNetCore.Mvc;
using OnlineDiaryAPI.DTOs;
using OnlineDiaryAPI.Repositories;

namespace OnlineDiaryAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class PtmAppointmentController : ControllerBase
    {
        private readonly PtmAppointmentRepository _repo;

        public PtmAppointmentController(PtmAppointmentRepository repo)
        {
            _repo = repo;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            return Ok(await _repo.GetAll());
        }

        [HttpPost]
        public async Task<IActionResult> Add(PtmAppointmentDto dto)
        {
            await _repo.Add(dto);
            return Ok("PTM Appointment Requested");
        }

        [HttpPut("{id}/status")]
        public async Task<IActionResult> UpdateStatus(int id, [FromBody] string status)
        {
            await _repo.UpdateStatus(id, status);
            return Ok("PTM Status Updated");
        }
    }
}
