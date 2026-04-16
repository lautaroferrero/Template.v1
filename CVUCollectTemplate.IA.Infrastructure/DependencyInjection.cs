using CVUCollectTemplate.IA.Application.Interfaces.Services;
using CVUCollectTemplate.IA.Application.Services;
using CVUCollectTemplate.IA.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace CVUCollectTemplate.IA.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddDbContext<AppDbContext>(options =>
            options.UseSqlServer(configuration.GetConnectionString("DefaultConnection")));

        services.AddScoped<IPasswordHasherService, PasswordHasherService>();

        // Registrar repositorios por módulo aquí:
        // services.AddScoped<IClienteRepository, ClienteRepository>();

        return services;
    }
}
