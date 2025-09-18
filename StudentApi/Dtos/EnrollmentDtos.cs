namespace StudentApi.Dtos;

public class EnrollmentCreateDto
{
    public int StudentId { get; set; }
    public int SectionId { get; set; }
    public string? Grade { get; set; }
}

public class EnrollmentReadDto
{
    public int Id { get; set; }
    public int StudentId { get; set; }
    public int SectionId { get; set; }
    public string? Grade { get; set; }
}
