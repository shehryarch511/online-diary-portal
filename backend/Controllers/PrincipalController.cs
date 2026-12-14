using Microsoft.AspNetCore.Mvc;
using OnlineDiaryAPI.Data;
using OnlineDiaryAPI.DTOs;
using OnlineDiaryAPI.Repositories;
using OnlineDiaryAPI.Utils;

namespace OnlineDiaryAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class PrincipalController : ControllerBase
    {
        private readonly PrincipalRepository _repo;
        private readonly SqlConnectionFactory _db;

        public PrincipalController(PrincipalRepository repo, SqlConnectionFactory db)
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
        public async Task<IActionResult> Add(PrincipalDto dto)
        {
            var pwdErr = await PasswordValidator.ValidateUniqueAsync(_db, dto.Password, dto.Email);
            if (pwdErr != null) return BadRequest(pwdErr);

            await _repo.Add(dto);
            return Ok("Principal Added");
        }

        [HttpPut]
        public async Task<IActionResult> Update(PrincipalDto dto)
        {
            if (!string.IsNullOrWhiteSpace(dto.Password))
            {
                var pwdErr = await PasswordValidator.ValidateUniqueAsync(_db, dto.Password, dto.Email);
                if (pwdErr != null) return BadRequest(pwdErr);
            }

            await _repo.Update(dto);
            return Ok("Principal Updated");
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            await _repo.Delete(id);
            return Ok("Principal Deleted");
        }
    }
}