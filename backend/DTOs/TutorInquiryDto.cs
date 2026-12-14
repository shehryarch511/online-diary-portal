namespace OnlineDiaryAPI.DTOs
{
    public class TutorInquiryDto
    {
        public int Id { get; set; }
        public int TutorId { get; set; }
        public string? TutorName { get; set; }
        public int? ParentId { get; set; }
        public string? ParentName { get; set; }
        public string? ParentPhone { get; set; }
        public string? StudentName { get; set; }
        public string? LocationQuery { get; set; }
        public string? SlotsQuery { get; set; }
        public string? FeesOffer { get; set; }
        public string? Message { get; set; }
        public string? Reply { get; set; }
        public string Status { get; set; } = "Pending"; // Pending, Replied, Accepted
        public DateTime Date { get; set; } = DateTime.UtcNow;
    }
}
