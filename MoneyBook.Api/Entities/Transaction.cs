namespace MoneyBook.Api.Entities;

public class Transaction
{
  public long Id { get; set; }

  public long UserId { get; set; }
  public User? User { get; set; }

  public long AccountId { get; set; }
  public Account? Account { get; set; }

  public long? CategoryId { get; set; }
  public Category? Category { get; set; }

  public required string Type { get; set; } // 'INCOME' or 'EXPENSE'
  public decimal Amount { get; set; }
  public string? Memo { get; set; }

  public DateTime OccurredAt { get; set; }

  public DateTime CreatedAt { get; set; }
  public DateTime UpdatedAt { get; set; }
}

