namespace MoneyBook.Api.Dtos;

public sealed class CategoryDto
{
  public long Id { get; init; }
  public required string Name { get; init; }
  public required string Type { get; init; }
  public string? Color { get; init; }
  public string? Icon { get; init; }
}

