namespace MoneyBook.Api.Dtos;

public sealed class CreateAccountRequest
{
  public long UserId { get; init; }
  public required string Name { get; init; }
  public required string Type { get; init; } // BANK, CARD, CASH (free-form for now)
  public decimal InitialBalance { get; init; }
}

