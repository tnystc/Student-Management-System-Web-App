namespace StudentApi.Dtos;

public class RegisterDto
{
    public string Email { get; set; } = null!;
    public string Password { get; set; } = null!;
    public string Role { get; set; } = "Student"; // "Student" | "Admin"
    public int? StudentId { get; set; }           // link existing student (optional)
}

public class LoginDto
{
    public string Email { get; set; } = null!;
    public string Password { get; set; } = null!;
}

public class AuthResponseDto
{
    public string Token { get; set; } = null!;
    public string Role { get; set; } = null!;
    public string Email { get; set; } = null!;
}
