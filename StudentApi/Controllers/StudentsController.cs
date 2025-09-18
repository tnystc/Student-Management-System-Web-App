using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StudentApi.Data;
using StudentApi.Models;
using StudentApi.Dtos;
using Microsoft.AspNetCore.Authorization;

namespace StudentApi.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class StudentsController : ControllerBase
{
    private readonly AppDbContext _db;

    public StudentsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<StudentReadDto>>> GetAll(
        [FromQuery] string? search,
        [FromQuery] string? sortBy,
        [FromQuery] string? sortDir,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10)
        
    {
        if (page < 1) page = 1;
        if (pageSize < 1) pageSize = 10;
        if (pageSize > 100) pageSize = 100;

        var query = _db.Students.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.ToLower();
            query = query.Where(s =>
                s.FirstName.ToLower().Contains(term) ||
                s.LastName.ToLower().Contains(term) ||
                s.Email.ToLower().Contains(term));
        }

        sortBy = sortBy?.ToLower();
        sortDir = sortDir?.ToLower();

        query = (sortBy, sortDir) switch
        {
            ("firstname", "desc") => query.OrderByDescending(s => s.FirstName),
            ("firstname", _) => query.OrderBy(s => s.FirstName),
            ("lastname", "desc") => query.OrderByDescending(s => s.LastName),
            ("lastname", _) => query.OrderBy(s => s.LastName),
            ("email", "desc") => query.OrderByDescending(s => s.Email),
            ("email", _) => query.OrderBy(s => s.Email),
            ("birthdate", "desc") => query.OrderByDescending(s => s.BirthDate),
            ("birthdate", _) => query.OrderBy(s => s.BirthDate),
            _ => query.OrderBy(s => s.Id)
        };

        var totalCount = await query.CountAsync();
        Response.Headers.Append("X-Total-Count", totalCount.ToString());

        var students = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(s => new StudentReadDto
            {
                Id = s.Id,
                FirstName = s.FirstName,
                LastName = s.LastName,
                Email = s.Email,
                BirthDate = s.BirthDate
            })
            .ToListAsync();

        return Ok(students);
    }


    // GET /api/students/5
    [HttpGet("{id:int}")]
    public async Task<ActionResult<StudentReadDto>> GetOne(int id)
    {
        var s = await _db.Students.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id);
        if (s is null) return NotFound();

        var dto = new StudentReadDto
        {
            Id = s.Id,
            FirstName = s.FirstName,
            LastName = s.LastName,
            Email = s.Email,
            BirthDate = s.BirthDate
        };
        return Ok(dto);
    }

    // POST /api/students
    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<ActionResult<StudentReadDto>> Create([FromBody] StudentCreateDto input)
    {
        var entity = new Student
        {
            FirstName = input.FirstName,
            LastName = input.LastName,
            Email = input.Email,
            BirthDate = input.BirthDate
        };

        entity.Email =entity.Email.Trim().ToLowerInvariant();

        _db.Students.Add(entity);

        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return Conflict("A student with this email already exists.");
        }

        var result = new StudentReadDto
        {
            Id = entity.Id,
            FirstName = entity.FirstName,
            LastName = entity.LastName,
            Email = entity.Email,
            BirthDate = entity.BirthDate
        };

        return CreatedAtAction(nameof(GetOne), new { id = entity.Id }, result);
    }

    // PUT /api/students/5
    [Authorize(Roles = "Admin")]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] StudentUpdateDto input)
    {
        var entity = await _db.Students.FirstOrDefaultAsync(s => s.Id == id);
        if (entity is null) return NotFound();

        entity.FirstName = input.FirstName;
        entity.LastName = input.LastName;
        entity.Email = input.Email;
        entity.BirthDate = input.BirthDate;

        entity.Email = entity.Email.Trim().ToLowerInvariant();

        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return Conflict("A student with this email already exists.");
        }

        return NoContent();
    }

    // DELETE /api/students/5
    [Authorize(Roles = "Admin")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var entity = await _db.Students.FindAsync(id);
        if (entity is null) return NotFound();

        _db.Students.Remove(entity);
        await _db.SaveChangesAsync();
        return NoContent();
    }
    
    

}
