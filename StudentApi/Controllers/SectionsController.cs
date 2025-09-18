using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StudentApi.Data;
using StudentApi.Dtos;
using StudentApi.Models;
using Microsoft.AspNetCore.Authorization;

namespace StudentApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SectionsController : ControllerBase
{
    private readonly AppDbContext _db;
    public SectionsController(AppDbContext db) => _db = db;

    // GET /api/sections
    [HttpGet]
    public async Task<ActionResult<IEnumerable<SectionReadDto>>> GetAll(
        [FromQuery] int? courseId,
        [FromQuery] int? termId,
        [FromQuery] string? sortBy,
        [FromQuery] string? sortDir,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10)
    {
        if (page < 1) page = 1;
        if (pageSize < 1) pageSize = 10;
        if (pageSize > 100) pageSize = 100;

        var q = _db.Sections.AsNoTracking().AsQueryable();

        if (courseId is not null)
            q = q.Where(s => s.CourseId == courseId.Value);

        if (termId is not null)
            q = q.Where(s => s.TermId == termId.Value);

        sortBy = sortBy?.ToLower();
        sortDir = sortDir?.ToLower();
        q = (sortBy, sortDir) switch
        {
            ("coursedId", "desc") => q.OrderByDescending(s => s.CourseId),
            ("courseId", _)      => q.OrderBy(s => s.CourseId),
            ("termId", "desc")    => q.OrderByDescending(s => s.TermId),
            ("termId", _)         => q.OrderBy(s => s.TermId),
            ("sectionNumber","desc") => q.OrderByDescending(s => s.SectionNumber),
            ("sectionNumber",_)      => q.OrderBy(s => s.SectionNumber),
            _                        => q.OrderBy(s => s.Id)
        };

        var total = await q.CountAsync();
        Response.Headers.Append("X-Total-Count", total.ToString());

        var items = await q
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(s => new SectionReadDto
            {
                Id = s.Id,
                CourseId = s.CourseId,
                TermId = s.TermId,
                SectionNumber = s.SectionNumber,
                Room = s.Room,
                Capacity = s.Capacity
            })
            .ToListAsync();

        return Ok(items);
    }

    // GET /api/sections/{id}
    [HttpGet("{id:int}")]
    public async Task<ActionResult<SectionReadDto>> GetOne(int id)
    {
        var s = await _db.Sections.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id);
        if (s is null) return NotFound();

        return Ok(new SectionReadDto
        {
            Id = s.Id,
            CourseId = s.CourseId,
            TermId = s.TermId,
            SectionNumber = s.SectionNumber,
            Room = s.Room,
            Capacity = s.Capacity
        });
    }

    // POST /api/sections
    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<ActionResult<SectionReadDto>> Create([FromBody] SectionCreateDto input)
    {
        // Make sure Course & Term exist (defensive)
        var courseExists = await _db.Courses.AnyAsync(c => c.Id == input.CourseId);
        var termExists   = await _db.Terms.AnyAsync(t => t.Id == input.TermId);
        if (!courseExists || !termExists) return BadRequest("Invalid CourseId or TermId.");

        var entity = new Section
        {
            CourseId = input.CourseId,
            TermId = input.TermId,
            SectionNumber = input.SectionNumber,
            Room = input.Room?.Trim(),
            Capacity = input.Capacity
        };

        _db.Sections.Add(entity);
        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return Conflict("This section (Course, Term, SectionNumber) already exists.");
        }

        var dto = new SectionReadDto
        {
            Id = entity.Id,
            CourseId = entity.CourseId,
            TermId = entity.TermId,
            SectionNumber = entity.SectionNumber,
            Room = entity.Room,
            Capacity = entity.Capacity
        };

        return CreatedAtAction(nameof(GetOne), new { id = entity.Id }, dto);
    }

    // PUT /api/sections/{id}
    [Authorize(Roles = "Admin")]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] SectionUpdateDto input)
    {
        var entity = await _db.Sections.FirstOrDefaultAsync(s => s.Id == id);
        if (entity is null) return NotFound();

        // Validate foreign keys
        var courseExists = await _db.Courses.AnyAsync(c => c.Id == input.CourseId);
        var termExists   = await _db.Terms.AnyAsync(t => t.Id == input.TermId);
        if (!courseExists || !termExists) return BadRequest("Invalid CourseId or TermId.");

        entity.CourseId = input.CourseId;
        entity.TermId = input.TermId;
        entity.SectionNumber = input.SectionNumber;
        entity.Room = input.Room?.Trim();
        entity.Capacity = input.Capacity;

        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return Conflict("This section (Course, Term, SectionNumber) already exists.");
        }

        return NoContent();
    }

    // DELETE /api/sections/{id}
    [Authorize(Roles = "Admin")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var entity = await _db.Sections.FindAsync(id);
        if (entity is null) return NotFound();

        _db.Sections.Remove(entity);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
