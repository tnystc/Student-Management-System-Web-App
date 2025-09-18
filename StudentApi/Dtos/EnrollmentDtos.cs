namespace StudentApi.Dtos;

public class EnrollmentCreateDto
{
    public int StudentId { get; set; }
    public int SectionId { get; set; }
}

// Admin-only endpoint will use this to set/change grades:
public class EnrollmentGradeUpdateDto
{
    public string? Grade { get; set; }
}

public class EnrollmentReadDto
{
    public int Id { get; set; }
    public int StudentId { get; set; }
    public int SectionId { get; set; }
    public string? Grade { get; set; }
}
