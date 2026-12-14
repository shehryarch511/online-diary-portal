namespace OnlineDiaryAPI.DTOs
{
    public class NurseryPhotoDto
    {
        public int Id { get; set; }
        public string? StudentName { get; set; }
        public string? ClassName { get; set; } = "Nursery-A";
        public string Caption { get; set; } = string.Empty;
        public string? PhotoUrl { get; set; }
        public string UploadedBy { get; set; } = string.Empty;
        public bool IncludedInChart { get; set; } = false;
        public DateTime Date { get; set; } = DateTime.Now;
    }
}
