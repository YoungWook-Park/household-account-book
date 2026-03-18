namespace MoneyBook.Api.Dtos;

public sealed class CreateCategoryRequest
{
  public long UserId { get; init; }
  public required string Name { get; init; }
  public required string Type { get; init; } // INCOME or EXPENSE
  public string? Color { get; init; }
  public string? Icon { get; init; }
}

