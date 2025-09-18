using Microsoft.AspNetCore.Identity;

namespace StudentApi.Models;

public class AppUser : IdentityUser<int>
{
    public int? StudentId { get; set; }
    public Student? Student { get; set; }
}