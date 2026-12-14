namespace OnlineDiaryAPI.DTOs
{
    public class ClassDto
    {
        public int Cid { get; set; }
        public string Cname { get; set; } = string.Empty;
        public string Section { get; set; } = string.Empty;
        public int? Capacity { get; set; }
        public string? RoomNo { get; set; }
        public int? ClassTeacherId { get; set; }
        public string? ClassTeacherName { get; set; }
        public bool AllowReassign { get; set; } = false;
        public bool SwapClassTeacher { get; set; } = false;
    }
}