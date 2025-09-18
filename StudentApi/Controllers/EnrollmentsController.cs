using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StudentApi.Data;
using StudentApi.Dtos;
using StudentApi.Models;

namespace StudentApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class EnrollmentsController : ControllerBase
{
    private readonly AppDbContext _db;
    public EnrollmentsController(AppDbContext db) => _db = db;

    // POST /api/enrollments
    [HttpPost]
    public async Task<ActionResult<EnrollmentReadDto>> Enroll([FromBody] EnrollmentCreateDto input)
    {
        // Validate existence
        var studentExists = await _db.Students.AnyAsync(s => s.Id == input.StudentId);
        var section = await _db.Sections.AsNoTracking().FirstOrDefaultAsync(sec => sec.Id == input.SectionId);
        if (!studentExists || section is null) return BadRequest("Invalid StudentId or SectionId.");

        // Capacity guard
        var currentCount = await _db.Enrollments.CountAsync(e => e.SectionId == input.SectionId);
        if (currentCount >= section.Capacity)
            return Conflict("Section is full.");

        var entity = new Enrollment
        {
            StudentId = input.StudentId,
            SectionId = input.SectionId,
            Grade = input.Grade
        };

        _db.Enrollments.Add(entity);
        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            // Unique (StudentId, SectionId) violated
            return Conflict("Student is already enrolled in this section.");
        }

        var dto = new EnrollmentReadDto
        {
            Id = entity.Id, StudentId = entity.StudentId, SectionId = entity.SectionId, Grade = entity.Grade
        };

        return CreatedAtAction(nameof(GetById), new { id = entity.Id }, dto);
    }

    // GET /api/enrollments/{id}
    [HttpGet("{id:int}")]
    public async Task<ActionResult<EnrollmentReadDto>> GetById(int id)
    {
        var e = await _db.Enrollments.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id);
        if (e is null) return NotFound();

        return Ok(new EnrollmentReadDto
        {
            Id = e.Id, StudentId = e.StudentId, SectionId = e.SectionId, Grade = e.Grade
        });
    }

    // GET /api/enrollments/by-student/{studentId}
    [HttpGet("by-student/{studentId:int}")]
    public async Task<ActionResult<IEnumerable<EnrollmentReadDto>>> ByStudent(int studentId)
    {
        var list = await _db.Enrollments.AsNoTracking()
            .Where(e => e.StudentId == studentId)
            .Select(e => new EnrollmentReadDto
            {
                Id = e.Id, StudentId = e.StudentId, SectionId = e.SectionId, Grade = e.Grade
            })
            .ToListAsync();

        return Ok(list);
    }

    // GET /api/enrollments/by-section/{sectionId}
    [HttpGet("by-section/{sectionId:int}")]
    public async Task<ActionResult<IEnumerable<EnrollmentReadDto>>> BySection(int sectionId)
    {
        var list = await _db.Enrollments.AsNoTracking()
            .Where(e => e.SectionId == sectionId)
            .Select(e => new EnrollmentReadDto
            {
                Id = e.Id, StudentId = e.StudentId, SectionId = e.SectionId, Grade = e.Grade
            })
            .ToListAsync();

        return Ok(list);
    }

    // DELETE /api/enrollments/{id}
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Unenroll(int id)
    {
        var entity = await _db.Enrollments.FindAsync(id);
        if (entity is null) return NotFound();

        _db.Enrollments.Remove(entity);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
