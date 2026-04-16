using System.Security.Cryptography;
using System.Text;
using CVUCollectTemplate.IA.Application.Interfaces.Services;
using Isopoh.Cryptography.Argon2;

namespace CVUCollectTemplate.IA.Application.Services;

public class PasswordHasherService : IPasswordHasherService
{
    private const int MemoryCost = 65536;
    private const int TimeCost = 3;
    private const int Lanes = 1;
    private const int HashLength = 32;
    private const int SaltLength = 16;

    public string Hash(string plainText)
    {
        byte[] salt = RandomNumberGenerator.GetBytes(SaltLength);

        Argon2Config config = new()
        {
            Type = Argon2Type.HybridAddressing,
            Version = Argon2Version.Nineteen,
            MemoryCost = MemoryCost,
            TimeCost = TimeCost,
            Lanes = Lanes,
            Threads = Lanes,
            HashLength = HashLength,
            Password = Encoding.UTF8.GetBytes(plainText),
            Salt = salt
        };

        using Argon2 argon2 = new(config);
        using Isopoh.Cryptography.SecureArray.SecureArray<byte> hash = argon2.Hash();
        return config.EncodeString(hash.Buffer);
    }

    public bool Verify(string plainText, string hash)
    {
        return Argon2.Verify(hash, plainText);
    }
}
