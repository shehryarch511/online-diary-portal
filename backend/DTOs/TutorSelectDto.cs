namespace OnlineDiaryAPI.DTOs
{
    public class TutorSelectDto
    {
        public int TutorId { get; set; }
        public int ParentId { get; set; }
        public int? Sid { get; set; }
        public string? StudentIds { get; set; }
    }
}
