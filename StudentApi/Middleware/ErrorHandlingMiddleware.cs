using System.Net;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;


namespace StudentApi.Middleware;

public sealed class ErrorHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ErrorHandlingMiddleware> _logger;

    public ErrorHandlingMiddleware(RequestDelegate next, ILogger<ErrorHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task Invoke(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (DbUpdateException dbx)
        {
            _logger.LogWarning(dbx, "Database update error");
            await WriteProblem(context,
                status: (int)HttpStatusCode.Conflict,
                title: "Database conflict",
                detail: dbx.InnerException?.Message ?? dbx.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception");
            await WriteProblem(context,
                status: (int)HttpStatusCode.InternalServerError,
                title: "An unexpected error occurred.",
                detail: ex.Message);
        }
    }

    private static async Task WriteProblem(HttpContext context, int status, string title, string? detail)
    {
        if (!context.Response.HasStarted)
        {
            context.Response.StatusCode = status;
            context.Response.ContentType = "application/json";
        }

        var payload = new
        {
            type = "about:blank",
            title,
            status,
            detail,
            traceId = context.TraceIdentifier
        };

        var json = JsonSerializer.Serialize(payload);
        await context.Response.WriteAsync(json);
    }
}
