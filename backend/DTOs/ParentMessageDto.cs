namespace OnlineDiaryAPI.DTOs
{
    public class ParentMessageDto
    {
        public int Id { get; set; }
        public int? ParentId { get; set; }
        public string? ParentName { get; set; }
        public string? StudentName { get; set; }
        public string? ClassName { get; set; }
        public string TeacherName { get; set; } = string.Empty;
        public string? Subject { get; set; }
        public string? MessageText { get; set; }
        public string? VoiceNote { get; set; } // Base64 audio URL
        public string? ReplyText { get; set; }
        public string? ReplyVoiceNote { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.Now;
    }
}
