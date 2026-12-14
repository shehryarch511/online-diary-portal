using Microsoft.AspNetCore.Mvc;
using OnlineDiaryAPI.DTOs;
using OnlineDiaryAPI.Repositories;

namespace OnlineDiaryAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ParentMessageController : ControllerBase
    {
        private readonly ParentMessageRepository _repo;

        public ParentMessageController(ParentMessageRepository repo)
        {
            _repo = repo;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            return Ok(await _repo.GetAll());
        }

        [HttpGet("teacher/{teacherName}")]
        public async Task<IActionResult> GetByTeacher(string teacherName)
        {
            return Ok(await _repo.GetByTeacher(teacherName));
        }

        [HttpGet("parent/{parentId}")]
        public async Task<IActionResult> GetByParent(int parentId)
        {
            return Ok(await _repo.GetByParent(parentId));
        }

        [HttpPost]
        public async Task<IActionResult> Add(ParentMessageDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.TeacherName))
            {
                return BadRequest("Teacher name is required.");
            }

            if (string.IsNullOrWhiteSpace(dto.MessageText) && string.IsNullOrWhiteSpace(dto.VoiceNote))
            {
                return BadRequest("Either a text message or a voice note is required.");
            }

            dto.CreatedAt = DateTime.Now;
            int newId = await _repo.Add(dto);
            dto.Id = newId;

            return Ok(dto);
        }

        public class ReplyModel
        {
            public string? ReplyText { get; set; }
            public string? ReplyVoiceNote { get; set; }
        }

        [HttpPost("{id}/reply")]
        public async Task<IActionResult> Reply(int id, [FromBody] ReplyModel model)
        {
            bool success = await _repo.Reply(id, model.ReplyText, model.ReplyVoiceNote);
            if (!success) return NotFound("Message not found.");
            return Ok(new { message = "Reply sent successfully." });
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            await _repo.Delete(id);
            return Ok(new { message = "Deleted" });
        }
    }
}
