using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using StudentApi.Dtos;
using StudentApi.Models;
using Microsoft.AspNetCore.Authorization;

namespace StudentApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly UserManager<AppUser> _users;
    private readonly RoleManager<IdentityRole<int>> _roles;
    private readonly IConfiguration _config;

    public AuthController(UserManager<AppUser> users, RoleManager<IdentityRole<int>> roles, IConfiguration config)
    {
        _users = users;
        _roles = roles;
        _config = config;
    }

    [AllowAnonymous]
    [HttpPost("register")]
    public async Task<ActionResult<AuthResponseDto>> Register(RegisterDto dto)
    {
        if (!await _roles.RoleExistsAsync(dto.Role))
        {
            await _roles.CreateAsync(new IdentityRole<int>(dto.Role));
        }

        var user = new AppUser
        {
            UserName = dto.Email.ToLowerInvariant(),
            Email = dto.Email.ToLowerInvariant(),
            StudentId = dto.StudentId
        };

        var result = await _users.CreateAsync(user, dto.Password);
        if (!result.Succeeded) return BadRequest(result.Errors);

        await _users.AddToRoleAsync(user, dto.Role);

        var token = CreateToken(user, dto.Role);
        return Ok(new AuthResponseDto { Token = token, Role = dto.Role, Email = user.Email! });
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
            new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new Claim(JwtRegisteredClaimNames.Email, user.Email!),
            new Claim(ClaimTypes.Email, user.Email!),
            new Claim(ClaimTypes.Role, role),
        };

        if (user.StudentId.HasValue)
            claims.Add(new Claim("studentId", user.StudentId.Value.ToString()));

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_config["Jwt:Key"]!));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: _config["Jwt:Issuer"],
            audience: null,
            claims: claims,
            expires: DateTime.UtcNow.AddHours(6),
            signingCredentials: creds);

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
