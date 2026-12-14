namespace OnlineDiaryAPI.DTOs
{
    public class LeaveApplicationDto
    {
        public int Id { get; set; }
        public string StudentName { get; set; } = string.Empty;
        public string? ClassName { get; set; }
        public string ParentName { get; set; } = string.Empty;
        public string Reason { get; set; } = string.Empty;
        public string FromDate { get; set; } = string.Empty;
        public string? ToDate { get; set; }
        public string Type { get; set; } = "Medical Leave";
        public string Status { get; set; } = "Pending";
        public DateTime AppliedDate { get; set; } = DateTime.Now;
    }
}
