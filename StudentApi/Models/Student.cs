using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

namespace StudentApi.Models;

[Index(nameof(Email), IsUnique = true)]
public class Student
{
    public int Id { get; set; }

    [Required, MaxLength(50)]
    public string FirstName { get; set; } = null!;

    [Required, MaxLength(50)]
    public string LastName { get; set; } = null!;

    [Required, MaxLength(100)]
    public string Email { get; set; } = null!;

    [DataType(DataType.Date)]
    public DateTime BirthDate { get; set; }

    public List<Enrollment> Enrollments { get; set; } = new();

}