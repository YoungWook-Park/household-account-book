namespace MoneyBook.Api.Dtos;

public sealed class DashboardSummaryDto
{
  public DateTime PeriodFrom { get; init; }
  public DateTime PeriodTo { get; init; }
  public decimal TotalBalanceAtPeriodTo { get; init; }
  public decimal IncomeInPeriod { get; init; }
  public decimal ExpenseInPeriod { get; init; }
  public decimal NetInPeriod { get; init; }
}

