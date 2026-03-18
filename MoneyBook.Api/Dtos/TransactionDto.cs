namespace MoneyBook.Api.Dtos;

public sealed class TransactionDto
{
  public long Id { get; init; }
  public DateTime OccurredAt { get; init; }
  public required string Type { get; init; } // 'INCOME' or 'EXPENSE'
  public decimal Amount { get; init; }
  public string? Memo { get; init; }
  public required string AccountName { get; init; }
  public string? CategoryName { get; init; }
}

