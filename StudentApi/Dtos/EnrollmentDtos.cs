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

public class EnrollmentAdminReadDto
{
    public int Id { get; set; }

    public int StudentId { get; set; }
    public string StudentFirstName { get; set; } = null!;
    public string StudentLastName  { get; set; } = null!;
    public string StudentEmail     { get; set; } = null!;

    public int SectionId { get; set; }
    public int SectionNumber { get; set; }

    public int CourseId { get; set; }
    public string CourseCode  { get; set; } = null!;
    public string CourseTitle { get; set; } = null!;

    public int TermId { get; set; }
    public string TermName { get; set; } = null!;
}
