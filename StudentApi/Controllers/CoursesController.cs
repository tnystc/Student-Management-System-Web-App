using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StudentApi.Data;
using StudentApi.Dtos;
using StudentApi.Models;
using Microsoft.AspNetCore.Authorization;

namespace StudentApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CoursesController : ControllerBase
{
    private readonly AppDbContext _db;
    public CoursesController(AppDbContext db) => _db = db;

    // GET /api/courses
    [HttpGet]
    public async Task<ActionResult<IEnumerable<CourseReadDto>>> GetAll(
        [FromQuery] string? search,
        [FromQuery] string? sortBy,
        [FromQuery] string? sortDir,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10)
    {
        if (page < 1) page = 1;
        if (pageSize < 1) pageSize = 10;
        if (pageSize > 100) pageSize = 100;

        var q = _db.Courses.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.ToLower();
            q = q.Where(c =>
                c.Code.ToLower().Contains(term) ||
                c.Title.ToLower().Contains(term));
        }

        sortBy = sortBy?.ToLower();
        sortDir = sortDir?.ToLower();
        q = (sortBy, sortDir) switch
        {
            ("code", "desc") => q.OrderByDescending(c => c.Code),
            ("code", _) => q.OrderBy(c => c.Code),
            ("title", "desc") => q.OrderByDescending(c => c.Title),
            ("title", _) => q.OrderBy(c => c.Title),
            ("credits", "desc") => q.OrderByDescending(c => c.Credits),
            ("credits", _) => q.OrderBy(c => c.Credits),
            _ => q.OrderBy(c => c.Id)
        };

        var total = await q.CountAsync();
        Response.Headers.Append("X-Total-Count", total.ToString());

        var items = await q
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(c => new CourseReadDto
            {
                Id = c.Id,
                Code = c.Code,
                Title = c.Title,
                Description = c.Description,
                Credits = c.Credits
            })
            .ToListAsync();

        return Ok(items);
    }

    // GET /api/courses/{id}
    [HttpGet("{id:int}")]
    public async Task<ActionResult<CourseReadDto>> GetOne(int id)
    {
        var c = await _db.Courses.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id);
        if (c is null) return NotFound();

        return Ok(new CourseReadDto
        {
            Id = c.Id,
            Code = c.Code,
            Title = c.Title,
            Description = c.Description,
            Credits = c.Credits
        });
    }

    // POST /api/courses
    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<ActionResult<CourseReadDto>> Create([FromBody] CourseCreateDto input)
    {
        var entity = new Course
        {
            Code = input.Code.Trim().ToUpperInvariant(), // normalize codes
            Title = input.Title.Trim(),
            Description = input.Description,
            Credits = input.Credits
        };

        _db.Courses.Add(entity);
        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return Conflict("A course with this code already exists.");
        }

        var dto = new CourseReadDto
        {
            Id = entity.Id,
            Code = entity.Code,
            Title = entity.Title,
            Description = entity.Description,
            Credits = entity.Credits
        };

        return CreatedAtAction(nameof(GetOne), new { id = entity.Id }, dto);
    }

    // PUT /api/courses/{id}
    [Authorize(Roles = "Admin")]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] CourseUpdateDto input)
    {
        var entity = await _db.Courses.FirstOrDefaultAsync(c => c.Id == id);
        if (entity is null) return NotFound();

        entity.Code = input.Code.Trim().ToUpperInvariant();
        entity.Title = input.Title.Trim();
        entity.Description = input.Description;
        entity.Credits = input.Credits;

        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return Conflict("A course with this code already exists.");
        }

        return NoContent();
    }

    // DELETE /api/courses/{id}
    [Authorize(Roles = "Admin")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var entity = await _db.Courses.FindAsync(id);
        if (entity is null) return NotFound();

        _db.Courses.Remove(entity);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
