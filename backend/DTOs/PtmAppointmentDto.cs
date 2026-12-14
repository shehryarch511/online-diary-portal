namespace OnlineDiaryAPI.DTOs
{
    public class PtmAppointmentDto
    {
        public int Id { get; set; }
        public string ParentName { get; set; } = string.Empty;
        public string TeacherName { get; set; } = string.Empty;
        public string? StudentName { get; set; }
        public string? ClassName { get; set; }
        public string RequestedDate { get; set; } = string.Empty;
        public string? RequestedTime { get; set; }
        public string? Topic { get; set; }
        public string Status { get; set; } = "Pending";
    }
}
