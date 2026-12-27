using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using PrecinctPulse.AI;
using PrecinctPulse.Application;
using PrecinctPulse.Domain;
using PrecinctPulse.Infrastructure;

var builder = WebApplication.CreateBuilder(args);
var config = builder.Configuration;
var services = builder.Services;
services.AddControllers();
services.AddLocalAI(config);
if (builder.Environment.IsDevelopment())
{
    services.AddCors(options => options.AddPolicy("LocalVite", policy => policy
        .WithOrigins("http://localhost:5173", "http://127.0.0.1:5173")
        .WithMethods("GET", "POST")
        .WithHeaders("Content-Type", "Authorization")));
}
services.AddDbContext<PulseDb>(o => o.UseMySQL(config.GetConnectionString("Pulse")
    ?? throw new InvalidOperationException("Set ConnectionStrings__Pulse")));
services.AddIdentityCore<IdentityUser>(o => o.Password.RequiredLength = 12)
    .AddRoles<IdentityRole>().AddEntityFrameworkStores<PulseDb>();
services.AddScoped<IAccountRepository, AccountRepository>();
services.AddScoped<IAuditRepository, AuditRepository>();
services.AddScoped<AccessService>();
var secret = config["JWT_KEY"];
if (secret is not { Length: >= 32 })
    throw new InvalidOperationException("Set JWT_KEY (32+ random characters) in PrecinctPulse.API User Secrets for Development or in the server environment.");
var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
services.AddSingleton(key);
services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(o =>
    o.TokenValidationParameters = new TokenValidationParameters {
        ValidateIssuerSigningKey = true, IssuerSigningKey = key,
        ValidAudience = "PrecinctPulse.Web", ValidIssuer = "PrecinctPulse.API",
        ClockSkew = TimeSpan.Zero, ValidateLifetime = true
    });
services.AddAuthorization();
var app = builder.Build();
using (var scope = app.Services.CreateScope())
{
    var provider = scope.ServiceProvider;
    var db = provider.GetRequiredService<PulseDb>();
    await db.Database.MigrateAsync();
    var roles = provider.GetRequiredService<RoleManager<IdentityRole>>();
    foreach (var role in new[] { Roles.Admin, Roles.Officer })
        if (!await roles.RoleExistsAsync(role) && !(await roles.CreateAsync(new(role))).Succeeded)
            throw new InvalidOperationException("Role setup failed");
    var accounts = provider.GetRequiredService<IAccountRepository>();
    if (await accounts.CountAsync() == 0 &&
        !await accounts.CreateAsync("admin", config["ADMIN_PASSWORD"] ?? "", Roles.Admin))
        throw new InvalidOperationException("Admin setup failed. Check ADMIN_PASSWORD in User Secrets or the server environment. Use at least 12 characters with uppercase, lowercase, a digit and a symbol.");
}
app.UseDefaultFiles();
app.UseStaticFiles();
app.UseRouting();
if (app.Environment.IsDevelopment()) app.UseCors("LocalVite");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapGet("/health", async (PulseDb db) => await db.Database.CanConnectAsync()
    ? Results.Ok(new { status = "ready" }) : Results.StatusCode(503));
app.Run();
