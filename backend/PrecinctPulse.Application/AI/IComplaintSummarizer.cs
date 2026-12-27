namespace PrecinctPulse.Application.AI;

public record ModelStatus(string Model, bool Ready);
public record SummaryResult(string Model, string Summary);

public interface IComplaintSummarizer
{
    Task<ModelStatus> StatusAsync(CancellationToken cancellationToken);
    Task<SummaryResult> SummarizeAsync(string narrative, CancellationToken cancellationToken);
}

public sealed class ModelUnavailableException(string message) : Exception(message);
