namespace StudentApi.Dtos;

public class SectionCreateDto
{
    public int CourseId { get; set; }
    public int TermId { get; set; }
    public int SectionNumber { get; set; } = 1;
    public string? Room { get; set; }
    public int Capacity { get; set; } = 30;
}

public class SectionUpdateDto
{
    public int CourseId { get; set; }
    public int TermId { get; set; }
    public int SectionNumber { get; set; } = 1;
    public string? Room { get; set; }
    public int Capacity { get; set; } = 30;
}

public class SectionReadDto
{
    public int Id { get; set; }
    public int CourseId { get; set; }
    public int TermId { get; set; }
    public int SectionNumber { get; set; }
    public string? Room { get; set; }
    public int Capacity { get; set; }
}
