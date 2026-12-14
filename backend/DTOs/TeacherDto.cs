namespace OnlineDiaryAPI.DTOs
{
    public class TeacherClassAssignmentDto
    {
        public int Cid { get; set; }
        public List<string> Subjects { get; set; } = new();
    }

    public class TeacherDto
    {
        public int Tid { get; set; }
        public string Tname { get; set; }
        public string Email { get; set; }
        public string? Phoneno { get; set; }
        public string? Subject { get; set; }
        public string Password { get; set; }
        public int? Cid { get; set; }
        public string? TeacherType { get; set; } = "SubjectTeacher"; // "ClassTeacher" or "SubjectTeacher"
        public string? Qualification { get; set; }
        public string? Experience { get; set; }
        public List<int>? ClassIds { get; set; }
        public List<TeacherClassAssignmentDto>? Assignments { get; set; }
        public bool AllowReassign { get; set; } = false;
        public bool SwapClassTeacher { get; set; } = false;
    }
}