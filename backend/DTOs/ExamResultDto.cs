namespace OnlineDiaryAPI.DTOs
{
    public class ExamResultDto
    {
        public int Id { get; set; }
        public string StudentName { get; set; } = string.Empty;
        public string? ClassName { get; set; }
        public string ExamTitle { get; set; } = string.Empty;
        public string Subject { get; set; } = string.Empty;
        public int MarksObtained { get; set; }
        public int TotalMarks { get; set; } = 100;
        public string? Grade { get; set; }
        public string? TeacherComments { get; set; }
        public DateTime Date { get; set; } = DateTime.Now;
    }
}
