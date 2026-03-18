using System.ComponentModel.DataAnnotations;

namespace MoneyBook.Api.Entities;

public class User
{
  public long Id { get; set; }

  [MaxLength(255)]
  public required string Email { get; set; }

  [MaxLength(255)]
  public required string PasswordHash { get; set; }

  [MaxLength(100)]
  public required string Name { get; set; }

  public DateTime CreatedAt { get; set; }
  public DateTime UpdatedAt { get; set; }

  public List<Account> Accounts { get; set; } = [];
  public List<Category> Categories { get; set; } = [];
  public List<Transaction> Transactions { get; set; } = [];
}

