using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StudentApi.Data;
using StudentApi.Dtos;
using StudentApi.Models;
using Microsoft.AspNetCore.Authorization;

namespace StudentApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class TermsController : ControllerBase
{
    private readonly AppDbContext _db;
    public TermsController(AppDbContext db) => _db = db;

    // GET /api/terms
    [HttpGet]
    public async Task<ActionResult<IEnumerable<TermReadDto>>> GetAll(
        [FromQuery] string? search,
        [FromQuery] string? sortBy,
        [FromQuery] string? sortDir,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10)
    {
        if (page < 1) page = 1;
        if (pageSize < 1) pageSize = 10;
        if (pageSize > 100) pageSize = 100;

        var q = _db.Terms.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.ToLower();
            q = q.Where(t => t.Name.ToLower().Contains(term));
        }

        sortBy = sortBy?.ToLower();
        sortDir = sortDir?.ToLower();
        q = (sortBy, sortDir) switch
        {
            ("name", "desc")      => q.OrderByDescending(t => t.Name),
            ("name", _)           => q.OrderBy(t => t.Name),
            ("startdate", "desc") => q.OrderByDescending(t => t.StartDate),
            ("startdate", _)      => q.OrderBy(t => t.StartDate),
            ("enddate", "desc")   => q.OrderByDescending(t => t.EndDate),
            ("enddate", _)        => q.OrderBy(t => t.EndDate),
            _                     => q.OrderBy(t => t.Id)
        };

        var total = await q.CountAsync();
        Response.Headers.Append("X-Total-Count", total.ToString());

        var items = await q
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(t => new TermReadDto
            {
                Id = t.Id, Name = t.Name, StartDate = t.StartDate, EndDate = t.EndDate
            })
            .ToListAsync();

        return Ok(items);
    }

    // GET /api/terms/{id}
    [HttpGet("{id:int}")]
    public async Task<ActionResult<TermReadDto>> GetOne(int id)
    {
        var t = await _db.Terms.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id);
        if (t is null) return NotFound();

        return Ok(new TermReadDto
        {
            Id = t.Id, Name = t.Name, StartDate = t.StartDate, EndDate = t.EndDate
        });
    }

    // POST /api/terms
    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<ActionResult<TermReadDto>> Create([FromBody] TermCreateDto input)
    {
        var entity = new Term
        {
            Name = input.Name.Trim(),
            StartDate = input.StartDate,
            EndDate = input.EndDate
        };

        _db.Terms.Add(entity);
        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return Conflict("A term with the same name and start date already exists.");
        }

        var dto = new TermReadDto
        {
            Id = entity.Id, Name = entity.Name, StartDate = entity.StartDate, EndDate = entity.EndDate
        };

        return CreatedAtAction(nameof(GetOne), new { id = entity.Id }, dto);
    }

    // PUT /api/terms/{id}
    [Authorize(Roles = "Admin")]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] TermUpdateDto input)
    {
        var entity = await _db.Terms.FirstOrDefaultAsync(t => t.Id == id);
        if (entity is null) return NotFound();

        entity.Name = input.Name.Trim();
        entity.StartDate = input.StartDate;
        entity.EndDate = input.EndDate;

        try
        {
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return Conflict("A term with the same name and start date already exists.");
        }

        return NoContent();
    }

    // DELETE /api/terms/{id}
    [Authorize(Roles = "Admin")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var entity = await _db.Terms.FindAsync(id);
        if (entity is null) return NotFound();

        _db.Terms.Remove(entity);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
