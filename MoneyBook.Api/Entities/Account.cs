namespace MoneyBook.Api.Entities;

public class Account
{
  public long Id { get; set; }

  public long UserId { get; set; }
  public User? User { get; set; }

  public required string Name { get; set; } // e.g. '국민은행 주계좌'

  public required string Type { get; set; } // e.g. 'BANK', 'CARD', 'CASH'

  public decimal InitialBalance { get; set; }

  public DateTime CreatedAt { get; set; }
  public DateTime UpdatedAt { get; set; }

  public List<Transaction> Transactions { get; set; } = [];
}

