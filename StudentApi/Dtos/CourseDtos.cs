namespace StudentApi.Dtos;

public class CourseCreateDto
{
    public string Code { get; set; } = null!;
    public string Title { get; set; } = null!;
    public string? Description { get; set; }
    public int Credits { get; set; } = 3;
}

public class CourseUpdateDto
{
    public string Code { get; set; } = null!;
    public string Title { get; set; } = null!;
    public string? Description { get; set; }
    public int Credits { get; set; } = 3;
}

public class CourseReadDto
{
    public int Id { get; set; }
    public string Code { get; set; } = null!;
    public string Title { get; set; } = null!;
    public string? Description { get; set; }
    public int Credits { get; set; }
}
