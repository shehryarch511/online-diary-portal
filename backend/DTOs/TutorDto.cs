namespace OnlineDiaryAPI.DTOs
{
    public class TutorDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string? Phoneno { get; set; }
        public string Password { get; set; } = string.Empty;
        public int? ParentId { get; set; }
        public int? Sid { get; set; }
        public string? StudentIds { get; set; } // Comma-separated student IDs for multi-child assignment (e.g. "10,11")
        public string? Subject { get; set; }  // e.g. "All Subjects", "Mathematics", "English"
        public string? Status { get; set; } = "Pending"; // 'Pending', 'Approved', 'Rejected'
        public string? Location { get; set; } // Residential area / location
        public string? AvailableSlots { get; set; } // Available free time slots
        public string? Fees { get; set; } // Expected monthly / hourly tuition fees
        public string? Experience { get; set; }
        public string? TargetClasses { get; set; } // Classes / grades the tutor teaches (e.g. "Class 1-5, Class 6-8, Grade 9-10")
    }
}
