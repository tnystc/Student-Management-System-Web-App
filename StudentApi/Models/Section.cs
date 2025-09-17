using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

namespace StudentApi.Models;

// A concrete offering of a Course in a Term (e.g., CS101 Fall 2025 Section 1)
[Index(nameof(CourseId), nameof(TermId), nameof(SectionNumber), IsUnique = true)]
public class Section
{
    public int Id { get; set; }

    [Required]
    public int CourseId { get; set; }
    public Course Course { get; set; } = null!;

    [Required]
    public int TermId { get; set; }
    public Term Term { get; set; } = null!;

    // e.g., 1, 2, A1, etc. (we’ll keep it int for simplicity)
    [Range(1, 999)]
    public int SectionNumber { get; set; } = 1;

    // Optional scheduling fields (fill later as needed)
    [MaxLength(50)]
    public string? Room { get; set; }

    [Range(1, 1000)]
    public int Capacity { get; set; } = 30;

    public List<Enrollment> Enrollments { get; set; } = new();
}
