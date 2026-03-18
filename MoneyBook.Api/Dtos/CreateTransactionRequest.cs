namespace MoneyBook.Api.Dtos;

public sealed class CreateTransactionRequest
{
  public long UserId { get; init; }
  public long AccountId { get; init; }
  public long? CategoryId { get; init; }
  public required string Type { get; init; } // INCOME or EXPENSE
  public decimal Amount { get; init; }
  public string? Memo { get; init; }
  public required DateTime OccurredAt { get; init; } // 거래 일시
}

