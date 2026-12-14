namespace OnlineDiaryAPI.DTOs
{
    public class ParentDto
    {
        public int Pid { get; set; }
        public string Pname { get; set; } = string.Empty;
        public string? Email { get; set; }
        public string? Phoneno { get; set; }
        public string? Password { get; set; }
        public int? Sid { get; set; }
    }
}