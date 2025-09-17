using Microsoft.EntityFrameworkCore;
using StudentApi.Data;

var builder = WebApplication.CreateBuilder(args);

// Add controllers (attribute-based API endpoints)
builder.Services.AddControllers();

// Register EF Core with SQLite, using our connection string
builder.Services.AddDbContext<AppDbContext>(opt =>
    opt.UseSqlite(builder.Configuration.GetConnectionString("Default")));

// Swagger (API documentation/testing in browser)
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// CORS (allow React dev server to call this API during development)
builder.Services.AddCors(opt =>
{
    opt.AddPolicy("AllowLocalDev", p =>
        p.WithOrigins("http://localhost:3000", "http://127.0.0.1:3000",
                      "http://localhost:5173", "http://127.0.0.1:5173")
         .AllowAnyHeader()
         .AllowAnyMethod());
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseMiddleware<StudentApi.Middleware.ErrorHandlingMiddleware>();
app.UseHttpsRedirection();
app.UseCors("AllowLocalDev");
app.MapControllers();

app.Run();
