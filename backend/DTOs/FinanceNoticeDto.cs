namespace OnlineDiaryAPI.DTOs
{
    public class FinanceNoticeDto
    {
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string Amount { get; set; } = string.Empty;
        public string? DueDate { get; set; }
        public string TargetType { get; set; } = "all";
        public string? TargetName { get; set; }
        public string Status { get; set; } = "Unpaid";
        public DateTime Date { get; set; } = DateTime.Now;
    }
}
