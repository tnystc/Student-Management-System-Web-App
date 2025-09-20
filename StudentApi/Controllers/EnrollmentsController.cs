using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StudentApi.Data;
using StudentApi.Dtos;
using StudentApi.Models;
using System.Security.Claims;

namespace StudentApi.Controllers;

[Authorize]  // must be logged in
[ApiController]
[Route("api/[controller]")]
public class EnrollmentsController : ControllerBase
{
    private readonly AppDbContext _db;
    public EnrollmentsController(AppDbContext db) => _db = db;

    // POST /api/enrollments  (Student can only enroll self; Admin can enroll anyone)
    [HttpPost]
    public async Task<ActionResult<EnrollmentReadDto>> Enroll([FromBody] EnrollmentCreateDto input)
    {
        // If role == Student, enforce "self only"
        if (User.IsInRole("Student"))
        {
            var claimStudentId = User.FindFirst("studentId")?.Value;
            if (string.IsNullOrEmpty(claimStudentId) || claimStudentId != input.StudentId.ToString())
                return Forbid(); // 403
        }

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
            Grade = null // students can't set grades
        };

        _db.Enrollments.Add(entity);
        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return Conflict("Student is already enrolled in this section.");
        }

        var dto = new EnrollmentReadDto
        {
            Id = entity.Id, StudentId = entity.StudentId, SectionId = entity.SectionId, Grade = entity.Grade
        };

        return CreatedAtAction(nameof(GetById), new { id = entity.Id }, dto);
    }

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

    [HttpGet("by-student/{studentId:int}")]
    public async Task<ActionResult<IEnumerable<EnrollmentReadDto>>> ByStudent(int studentId)
    {
        // Students can only view their own enrollments
        if (User.IsInRole("Student"))
        {
            var claimStudentId = User.FindFirst("studentId")?.Value;
            if (string.IsNullOrEmpty(claimStudentId) || claimStudentId != studentId.ToString())
                return Forbid();
        }

        var list = await _db.Enrollments.AsNoTracking()
            .Where(e => e.StudentId == studentId)
            .Select(e => new EnrollmentReadDto { Id = e.Id, StudentId = e.StudentId, SectionId = e.SectionId, Grade = e.Grade })
            .ToListAsync();

        return Ok(list);
    }

    [HttpGet("by-section/{sectionId:int}")]
    [Authorize(Roles = "Admin")] // only admins can list a full roster
    public async Task<ActionResult<IEnumerable<EnrollmentReadDto>>> BySection(int sectionId)
    {
        var list = await _db.Enrollments.AsNoTracking()
            .Where(e => e.SectionId == sectionId)
            .Select(e => new EnrollmentReadDto { Id = e.Id, StudentId = e.StudentId, SectionId = e.SectionId, Grade = e.Grade })
            .ToListAsync();

        return Ok(list);
    }

    // Admin-only: set/change grade
    [HttpPut("{id:int}/grade")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> SetGrade(int id, [FromBody] EnrollmentGradeUpdateDto input)
    {
        var entity = await _db.Enrollments.FirstOrDefaultAsync(e => e.Id == id);
        if (entity is null) return NotFound();

        entity.Grade = input.Grade;
        await _db.SaveChangesAsync();
        return NoContent();
    }

    // Admin or the student themself can unenroll:
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Unenroll(int id)
    {
        var entity = await _db.Enrollments.FindAsync(id);
        if (entity is null) return NotFound();

        if (User.IsInRole("Student"))
        {
            var claimStudentId = User.FindFirst("studentId")?.Value;
            if (string.IsNullOrEmpty(claimStudentId) || claimStudentId != entity.StudentId.ToString())
                return Forbid();
        }

        _db.Enrollments.Remove(entity);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    // GET /api/enrollments/admin-list
    // Lists enrollments with Student + Section + Course + Term (Admin-only)
    [HttpGet("admin-list")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<IEnumerable<EnrollmentAdminReadDto>>> AdminList(
        [FromQuery] string? search,
        [FromQuery] int? courseId,
        [FromQuery] int? termId,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10)
    {
        if (page < 1) page = 1;
        if (pageSize < 1) pageSize = 10;
        if (pageSize > 100) pageSize = 100;

        var q = _db.Enrollments.AsNoTracking()
            .Select(e => new
            {
                e.Id,
                Student = e.Student,
                Section = e.Section,
                CourseId = e.Section.CourseId,
                Course = e.Section.Course,
                TermId = e.Section.TermId,
                Term = e.Section.Term
            })
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.ToLower();
            q = q.Where(x =>
                x.Student.FirstName.ToLower().Contains(term) ||
                x.Student.LastName.ToLower().Contains(term) ||
                x.Student.Email.ToLower().Contains(term) ||
                x.Course.Code.ToLower().Contains(term) ||
                x.Course.Title.ToLower().Contains(term) ||
                x.Term.Name.ToLower().Contains(term));
        }

        if (courseId is not null) q = q.Where(x => x.CourseId == courseId.Value);
        if (termId   is not null) q = q.Where(x => x.TermId   == termId.Value);

        var total = await q.CountAsync();
        Response.Headers.Append("X-Total-Count", total.ToString());

        var items = await q
            .OrderBy(x => x.Student.LastName).ThenBy(x => x.Student.FirstName)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(x => new EnrollmentAdminReadDto
            {
                Id = x.Id,
                StudentId = x.Student.Id,
                StudentFirstName = x.Student.FirstName,
                StudentLastName  = x.Student.LastName,
                StudentEmail     = x.Student.Email,
                SectionId = x.Section.Id,
                SectionNumber = x.Section.SectionNumber,
                CourseId = x.Course.Id,
                CourseCode  = x.Course.Code,
                CourseTitle = x.Course.Title,
                TermId = x.Term.Id,
                TermName = x.Term.Name
            })
            .ToListAsync();

        return Ok(items);
    }
}
