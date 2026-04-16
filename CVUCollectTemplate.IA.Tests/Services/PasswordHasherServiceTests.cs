using CVUCollectTemplate.IA.Application.Services;
using FluentAssertions;

namespace CVUCollectTemplate.IA.Tests.Services;

public class PasswordHasherServiceTests
{
    private readonly PasswordHasherService _sut;

    public PasswordHasherServiceTests()
    {
        _sut = new PasswordHasherService();
    }

    [Fact]
    public void Hash_ShouldReturnNonEmptyString()
    {
        string hash = _sut.Hash("password123");

        hash.Should().NotBeNullOrWhiteSpace();
    }

    [Fact]
    public void Hash_ShouldProduceDifferentHashesForSameInput()
    {
        string hash1 = _sut.Hash("password123");
        string hash2 = _sut.Hash("password123");

        hash1.Should().NotBe(hash2);
    }

    [Fact]
    public void Verify_WithCorrectPassword_ShouldReturnTrue()
    {
        string password = "password123";
        string hash = _sut.Hash(password);

        bool result = _sut.Verify(password, hash);

        result.Should().BeTrue();
    }

    [Fact]
    public void Verify_WithWrongPassword_ShouldReturnFalse()
    {
        string hash = _sut.Hash("password123");

        bool result = _sut.Verify("wrongpassword", hash);

        result.Should().BeFalse();
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Hash_WithEmptyOrWhitespace_ShouldStillReturnHash(string input)
    {
        string hash = _sut.Hash(input);

        hash.Should().NotBeNullOrWhiteSpace();
    }
}
