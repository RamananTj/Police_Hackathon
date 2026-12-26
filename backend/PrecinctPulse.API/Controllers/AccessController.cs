using System.ComponentModel.DataAnnotations;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using PrecinctPulse.Application;
using PrecinctPulse.Domain;

namespace PrecinctPulse.API.Controllers;

public sealed class Credentials
{
    [Required, RegularExpression("^[a-z0-9._-]{3,40}$")]
    public required string Username { get; init; }
    [Required, StringLength(128)]
    public required string Password { get; init; }
}

[ApiController, Route("api/v1"), Authorize]
public sealed class AccessController(AccessService access, IAccountRepository accounts,
            IAuditRepository audit, SymmetricSecurityKey key) : ControllerBase
{
    [HttpPost("auth/login"), AllowAnonymous]
    public async Task<IActionResult> Login(Credentials input)
    {
        var role = await access.LoginAsync(input.Username, input.Password);
        if (role == null)
            return Unauthorized();
        var jwt = new JwtSecurityToken("PrecinctPulse.API", "PrecinctPulse.Web",
            [new Claim(ClaimTypes.Name, input.Username), new Claim(ClaimTypes.Role, role)],
            expires: DateTime.UtcNow.AddMinutes(30),
            signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256));
        return Ok(new { token = new JwtSecurityTokenHandler().WriteToken(jwt) });
    }

    [HttpGet("workspace")]
    public async Task<IActionResult> Workspace()
    {
        var admin = User.IsInRole(Roles.Admin);
        var username = User.Identity!.Name!;
        return Ok(new {
            username, role = admin ? Roles.Admin : Roles.Officer,
            accountCount = admin ? await accounts.CountAsync() : (int?)null,
            events = await audit.RecentAsync(admin ? null : username)
        });
    }

    [HttpPost("officers"), Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> CreateOfficer(Credentials input) =>
        await access.AddOfficerAsync(User.Identity!.Name!, input.Username, input.Password)
            ? NoContent() : BadRequest();
}
