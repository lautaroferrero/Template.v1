namespace CVUCollectTemplate.IA.Application.Interfaces.Services;

public interface IPasswordHasherService
{
    string Hash(string plainText);
    bool Verify(string plainText, string hash);
}
