namespace OnlineDiaryAPI.DTOs
{
    public class ComplaintDto
    {
        public int Id { get; set; }
        public int ParentId { get; set; }
        public string TeacherName { get; set; } = "";
        public string Message { get; set; } = "";
        public string Status { get; set; } = "Pending";
        public DateTime Date { get; set; } = DateTime.Now;
    }
}
