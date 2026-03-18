namespace MoneyBook.Api.Dtos;

public sealed class AccountDto
{
  public long Id { get; init; }
  public required string Name { get; init; }
  public required string Type { get; init; }
  public decimal InitialBalance { get; init; }
  public decimal Balance { get; init; }
}

