using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PrecinctPulse.Application.AI;

namespace PrecinctPulse.API.Controllers;

[Authorize, ApiController, Route("api/v1/ai")]
public sealed class AiController(IComplaintSummarizer analyzer) : ControllerBase
{
    public sealed class SummaryRequest
    {
        [Required, StringLength(2000, MinimumLength = 3)]
        public required string CrimeAdditionalInformation { get; init; }
    }

    [HttpGet("status")]
    public Task<IActionResult> Status(CancellationToken ct) =>
        RunAsync(() => analyzer.StatusAsync(ct), ct);

    [HttpPost("summarize")]
    public Task<IActionResult> Summarize(SummaryRequest request, CancellationToken ct) =>
        RunAsync(() => analyzer.SummarizeAsync(request.CrimeAdditionalInformation.Trim(), ct), ct);

    private async Task<IActionResult> RunAsync<T>(Func<Task<T>> operation, CancellationToken ct)
    {
        try { return Ok(await operation()); }
        catch (ModelUnavailableException ex) { return Problem(statusCode: 503, detail: ex.Message); }
        catch (HttpRequestException)
        {
            return Problem(statusCode: 503, detail: "Check that Ollama is running and the local model is available.");
        }
        catch (OperationCanceledException) when (!ct.IsCancellationRequested)
        {
            return Problem(statusCode: 504, detail: "Ollama timed out. Try a shorter complaint or retry after the model loads.");
        }
        catch (JsonException)
        {
            return Problem(statusCode: 502, detail: "The model returned an incomplete summary. Try a shorter complaint.");
        }
    }
}
