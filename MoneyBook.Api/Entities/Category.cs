namespace MoneyBook.Api.Entities;

public class Category
{
  public long Id { get; set; }

  public long UserId { get; set; }
  public User? User { get; set; }

  public required string Name { get; set; } // e.g. '식비'
  public required string Type { get; set; } // 'INCOME' or 'EXPENSE'
  public string? Color { get; set; } // e.g. '#FF9900'
  public string? Icon { get; set; } // e.g. 'food', 'bus'

  public DateTime CreatedAt { get; set; }
  public DateTime UpdatedAt { get; set; }

  public List<Transaction> Transactions { get; set; } = [];
}

