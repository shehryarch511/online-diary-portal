namespace OnlineDiaryAPI.DTOs
{
    public class TeacherReviewDto
    {
        public int Id { get; set; }
        public string TeacherName { get; set; } = string.Empty;
        public string ParentName { get; set; } = string.Empty;
        public string? StudentName { get; set; }
        public int Rating { get; set; } = 5;
        public string Comment { get; set; } = string.Empty;
        public string? Subject { get; set; }
        public DateTime Date { get; set; } = DateTime.Now;
    }
}
