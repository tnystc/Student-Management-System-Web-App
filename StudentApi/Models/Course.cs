using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

namespace StudentApi.Models;

[Index(nameof(Code), IsUnique = true)]
public class Course
{
    public int Id { get; set; }

    // e.g., "CS101"
    [Required, MaxLength(20)]
    public string Code { get; set; } = null!;

    // e.g., "Intro to Computer Science"
    [Required, MaxLength(200)]
    public string Title { get; set; } = null!;

    [MaxLength(2000)]
    public string? Description { get; set; }

    [Range(0, 30)]
    public int Credits { get; set; } = 3;

    public List<Section> Sections { get; set; } = new();
}
