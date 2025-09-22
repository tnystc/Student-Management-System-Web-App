using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using StudentApi.Dtos;
using StudentApi.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using StudentApi.Data;

namespace StudentApi.Controllers;


[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly UserManager<AppUser> _users;
    private readonly RoleManager<IdentityRole<int>> _roles;
    private readonly IConfiguration _config;
    private readonly SymmetricSecurityKey _key;
    private readonly AppDbContext _db;
    public AuthController(UserManager<AppUser> users, RoleManager<IdentityRole<int>> roles, IConfiguration config, AppDbContext db)
    {
        _users = users;
        _roles = roles;
        _config = config;
        _key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_config["Jwt:Key"]!));
        _db = db;
    }
    
    [AllowAnonymous]
    [HttpPost("register")]
    public async Task<ActionResult<AuthResponseDto>> Register(RegisterDto dto)
    {
        var role = (dto.Role ?? "Student").Trim();
        if (role != "Student" && role != "Admin")
            return BadRequest("Role must be 'Student' or 'Admin'.");

        if (!await _roles.RoleExistsAsync(role))
            await _roles.CreateAsync(new IdentityRole<int>(role));

        var user = new AppUser
        {
            UserName = dto.Email.ToLowerInvariant(),
            Email    = dto.Email.ToLowerInvariant(),
            StudentId = null // default to null; only set if validated below
        };

        // Only link a student when role is Student AND the student exists
        if (role == "Student" && dto.StudentId is int sid)
        {
            var exists = await _db.Students.AnyAsync(s => s.Id == sid);
            if (!exists)
                return BadRequest("StudentId not found.");
            user.StudentId = sid;
        }

        var result = await _users.CreateAsync(user, dto.Password);
        if (!result.Succeeded) return BadRequest(result.Errors);

        await _users.AddToRoleAsync(user, role);

        var token = CreateToken(user, role);
        return Ok(new AuthResponseDto { Token = token, Role = role, Email = user.Email! });
    }


    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<ActionResult<AuthResponseDto>> Login(LoginDto dto)
    {
        var email = dto.Email.ToLowerInvariant();
        var user = await _users.FindByEmailAsync(email);
        if (user is null) return Unauthorized("Invalid credentials.");

        var ok = await _users.CheckPasswordAsync(user, dto.Password);
        if (!ok) return Unauthorized("Invalid credentials.");

        var roles = await _users.GetRolesAsync(user);
        var role = roles.FirstOrDefault() ?? "Student";

        var token = CreateToken(user, role);
        return Ok(new AuthResponseDto { Token = token, Role = role, Email = user.Email! });
    }

    private string CreateToken(AppUser user, string role)
    {
        var claims = new List<Claim>
        {
            new(ClaimTypes.Email, user.Email!),
            new(ClaimTypes.Role, role),
        };

        // Add studentId claim if the user has one
        if (user.StudentId.HasValue)
        {
            claims.Add(new("studentId", user.StudentId.Value.ToString()));
        }

        var creds = new SigningCredentials(_key, SecurityAlgorithms.HmacSha256);
        var token = new JwtSecurityToken(
            issuer: _config["Jwt:Issuer"],
            audience: _config["Jwt:Audience"],
            claims: claims,
            expires: DateTime.UtcNow.AddDays(7),
            signingCredentials: creds
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    [Authorize]
    [HttpGet("whoami")]
    public ActionResult<object> WhoAmI()
    {
        var email = User.FindFirst(System.Security.Claims.ClaimTypes.Email)?.Value;
        var role = User.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value ?? "Student";
        var studentId = User.FindFirst("studentId")?.Value;

        return Ok(new
        {
            email,
            role,
            studentId = string.IsNullOrEmpty(studentId) ? (int?)null : int.Parse(studentId)
        });
    }

    [AllowAnonymous]
    [HttpGet("test")]
    public ActionResult<object> Test()
    {
        return Ok(new { message = "API is working", timestamp = DateTime.UtcNow });
    }

}
