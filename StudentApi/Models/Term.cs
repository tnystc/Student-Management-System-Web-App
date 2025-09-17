using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

namespace StudentApi.Models;

[Index(nameof(Name), nameof(StartDate), IsUnique = true)]
public class Term
{
    public int Id { get; set; }

    // e.g., "Fall 2025"
    [Required, MaxLength(50)]
    public string Name { get; set; } = null!;

    [DataType(DataType.Date)]
    public DateTime StartDate { get; set; }

    [DataType(DataType.Date)]
    public DateTime EndDate { get; set; }

    public List<Section> Sections { get; set; } = new();
}
