using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using PrecinctPulse.Application;
using PrecinctPulse.Domain;

namespace PrecinctPulse.Infrastructure;

public sealed class PulseDb(DbContextOptions<PulseDb> options) : IdentityDbContext<IdentityUser>(options)
{
    public DbSet<AuditEntry> Activity => Set<AuditEntry>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);
        builder.Entity<AuditEntry>().HasIndex(x => x.OccurredUtc);
        // Keep Identity composite keys within utf8mb4 index limits.
        foreach (var entity in builder.Model.GetEntityTypes())
            foreach (var property in entity.GetProperties())
                if (property.IsKey() && property.ClrType == typeof(string))
                    property.SetMaxLength(128);
    }
}

public sealed class AuditRepository(PulseDb db) : IAuditRepository
{
    public async Task RecordAsync(AuditEntry entry)
    {
        db.Activity.Add(entry);
        await db.SaveChangesAsync();
    }

    public Task<List<AuditEntry>> RecentAsync(string? actor) =>
        db.Activity.AsNoTracking().Where(x => actor == null || x.Actor == actor)
            .OrderByDescending(x => x.Id).Take(20).ToListAsync();
}

public sealed class AccountRepository(UserManager<IdentityUser> users, PulseDb db) : IAccountRepository
{
    public Task<int> CountAsync() => users.Users.CountAsync();

    public async Task<bool> CreateAsync(string name, string password, string role)
    {
        await using var tx = await db.Database.BeginTransactionAsync();
        var user = new IdentityUser(name);
        if (!(await users.CreateAsync(user, password)).Succeeded) return false;
        if (!(await users.AddToRoleAsync(user, role)).Succeeded) return false;
        await tx.CommitAsync();
        return true;
    }

    public async Task<string?> AuthenticateAsync(string name, string password)
    {
        var user = await users.FindByNameAsync(name);
        if (user == null || await users.IsLockedOutAsync(user)) return null;
        if (!await users.CheckPasswordAsync(user, password))
        {
            await users.AccessFailedAsync(user);
            return null;
        }
        await users.ResetAccessFailedCountAsync(user);
        return (await users.GetRolesAsync(user)).SingleOrDefault();
    }
}
