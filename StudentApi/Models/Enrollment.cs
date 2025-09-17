using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

namespace StudentApi.Models;

// Student enrollment into a Section (many-to-many with payload)
[Index(nameof(StudentId), nameof(SectionId), IsUnique = true)]
public class Enrollment
{
    public int Id { get; set; }

    [Required]
    public int StudentId { get; set; }
    public Student Student { get; set; } = null!;

    [Required]
    public int SectionId { get; set; }
    public Section Section { get; set; } = null!;

    // Optional: letter or numeric grade later
    [MaxLength(10)]
    public string? Grade { get; set; }
}
