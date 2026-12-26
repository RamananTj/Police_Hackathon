namespace PrecinctPulse.Domain;

public static class Roles
{
    public const string Admin = "Administrator";
    public const string Officer = "Officer";
}

public sealed class AuditEntry
{
    public long Id { get; set; }
    public required string Actor { get; init; }
    public required string Action { get; init; }
    public DateTime OccurredUtc { get; init; } = DateTime.UtcNow;
}
