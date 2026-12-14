namespace OnlineDiaryAPI.DTOs
{
    public class SchoolNoticeDto
    {
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Content { get; set; } = string.Empty;
        public string TargetAudience { get; set; } = "All Parents";
        public string SentBy { get; set; } = "Principal";
        public string Category { get; set; } = "Notice";
        public string Status { get; set; } = "Pending";
        public DateTime Date { get; set; } = DateTime.Now;
    }
}
