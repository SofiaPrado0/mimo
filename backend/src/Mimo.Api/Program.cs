using System.Text.Json;
using Mimo.Api;
using Mimo.Api.Dados;
using Npgsql;

var builder = WebApplication.CreateBuilder(args);

builder.Services.ConfigureHttpJsonOptions(options =>
{
    options.SerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower;
    options.SerializerOptions.RespectNullableAnnotations = true;
    options.SerializerOptions.RespectRequiredConstructorParameters = true;
});
builder.Services.AddCors(options => options.AddDefaultPolicy(policy => policy
    .WithOrigins("http://localhost:8081", "http://127.0.0.1:8081")
    .AllowAnyMethod()
    .AllowAnyHeader()));
builder.Services.AddSingleton(services =>
{
    var connection = services.GetRequiredService<IConfiguration>().GetConnectionString("Mimo");
    return NpgsqlDataSource.Create(connection ?? throw new InvalidOperationException(
        "Defina ConnectionStrings__Mimo antes de iniciar a API."));
});
builder.Services.AddScoped<Banco>();

var app = builder.Build();

if (args.Contains("--migrar"))
{
    var database = app.Services.GetRequiredService<NpgsqlDataSource>();
    var script = Path.Combine(AppContext.BaseDirectory, "database", "001_usuarios.sql");
    await using var command = database.CreateCommand(await File.ReadAllTextAsync(script));
    await command.ExecuteNonQueryAsync();
    Console.WriteLine("Estrutura do Mimo atualizada.");
    return;
}

app.UseCors();
app.UseMiddleware<ErrosDaApi>();
app.MapGet("/", () => Results.Ok(new { nome = "Mimo" }));
app.MapUsuarios();
app.Run();

public partial class Program;
