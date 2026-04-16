using Microsoft.AspNetCore.Mvc;

namespace CVUCollectTemplate.IA.API.Controllers;

// EJEMPLO — eliminar cuando se cree el primer controller real.
// Patrón obligatorio:
//   1. El controller recibe el request y llama al service.
//   2. Toda la lógica de negocio vive en el service, nunca aquí.
//   3. El try/catch va en el controller, nunca en el service.

[ApiController]
[Route("api/[controller]")]
public class ExampleController : ControllerBase
{
    private readonly ILogger<ExampleController> _logger;

    // Inyectar el service correspondiente en lugar de ILogger directamente.
    // Ejemplo: private readonly IExampleService _exampleService;

    public ExampleController(ILogger<ExampleController> logger)
    {
        _logger = logger;
    }

    [HttpGet("{id:int}")]
    public ActionResult<string> GetById(int id)
    {
        try
        {
            // string result = _exampleService.GetById(id);
            // return Ok(result);
            return Ok($"id={id}");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error en GetById con id={Id}", id);
            return StatusCode(500, "Error interno del servidor.");
        }
    }
}
