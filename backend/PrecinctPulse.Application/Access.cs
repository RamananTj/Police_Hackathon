using PrecinctPulse.Domain;

namespace PrecinctPulse.Application;

public interface IAuditRepository
{
    Task RecordAsync(AuditEntry entry);
    Task<List<AuditEntry>> RecentAsync(string? actor);
}

public interface IAccountRepository
{
    Task<bool> CreateAsync(string name, string password, string role);
    Task<string?> AuthenticateAsync(string name, string password);
    Task<int> CountAsync();
}

public sealed class AccessService(IAccountRepository accounts, IAuditRepository audit)
{
    public async Task<string?> LoginAsync(string name, string password)
    {
        var role = await accounts.AuthenticateAsync(name, password);
        await audit.RecordAsync(new AuditEntry {
            Actor = role == null ? "Unknown" : name,
            Action = role == null ? "Sign-in denied" : "Signed in"
        });
        return role;
    }

    public async Task<bool> AddOfficerAsync(string actor, string name, string password)
    {
        if (!await accounts.CreateAsync(name, password, Roles.Officer))
            return false;
        await audit.RecordAsync(new AuditEntry { Actor = actor, Action = $"Created officer {name}" });
        return true;
    }
}
