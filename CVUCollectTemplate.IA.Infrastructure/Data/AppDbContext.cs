using Microsoft.EntityFrameworkCore;

namespace CVUCollectTemplate.IA.Infrastructure.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Ejemplo: modelBuilder.HasDefaultSchema("SEGURIDAD");

        // Convención global: nombres de tabla y columna tal cual están en el esquema SQL.
        // Usar [Table("NOMBRE_TABLA")] y [Column("NombreColumna")] en cada entidad.
    }
}
