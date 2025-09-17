namespace StudentApi.Dtos;

public class StudentCreateDto
{
    public string FirstName { get; set; } = null!;
    public string LastName  { get; set; } = null!;
    public string Email     { get; set; } = null!;
    public DateTime BirthDate { get; set; }
}

public class StudentUpdateDto
{
    public string FirstName { get; set; } = null!;
    public string LastName  { get; set; } = null!;
    public string Email     { get; set; } = null!;
    public DateTime BirthDate { get; set; }
}

public class StudentReadDto
{
    public int Id { get; set; }
    public string FirstName { get; set; } = null!;
    public string LastName  { get; set; } = null!;
    public string Email     { get; set; } = null!;
    public DateTime BirthDate { get; set; }
}
