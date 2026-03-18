using Microsoft.EntityFrameworkCore;
using System.Data;
using MoneyBook.Api.Data;
using MoneyBook.Api.Entities;
using MoneyBook.Api.Dtos;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenApi();
builder.Services.AddProblemDetails();

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
        policy
            .WithOrigins("http://localhost:5173", "http://127.0.0.1:5173")
            .AllowAnyHeader()
            .AllowAnyMethod()
            .WithExposedHeaders("Content-Disposition"));
});

var connectionString = builder.Configuration.GetConnectionString("MoneyBook");
if (string.IsNullOrWhiteSpace(connectionString))
{
    throw new InvalidOperationException("Missing connection string: ConnectionStrings:MoneyBook");
}

builder.Services.AddDbContext<MoneyBookDbContext>(options =>
{
    options.UseSqlServer(connectionString);
});

var app = builder.Build();

// Local dev uses HTTP most of the time (Vite proxy). HTTPS redirection can cause
// redirect + certificate issues in the browser.
if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}
app.UseCors();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.MapGet("/api/health", () => Results.Ok(new { status = "ok" }));

static (DateTime from, DateTime to) NormalizePeriod(DateTime? from, DateTime? to)
{
    var now = DateTime.Now;
    var periodFrom = from ?? new DateTime(now.Year, now.Month, 1);

    var periodTo = to ?? now;
    // If client passed a date without time, treat it as inclusive (end of day).
    if (to.HasValue && to.Value.TimeOfDay == TimeSpan.Zero)
    {
        periodTo = to.Value.Date.AddDays(1).AddTicks(-1);
    }

    return (periodFrom, periodTo);
}

static string NormalizeType(string? type)
{
    if (string.IsNullOrWhiteSpace(type)) return string.Empty;
    return type.Trim().ToUpperInvariant();
}

app.MapGet("/api/dashboard/summary", async (
    MoneyBookDbContext db,
    long userId,
    DateTime? from,
    DateTime? to,
    CancellationToken cancellationToken) =>
{
    if (userId <= 0) return Results.BadRequest("userId must be provided.");

    var (periodFrom, periodTo) = NormalizePeriod(from, to);

    var incomeExpense = await db.Transactions
        .Where(t => t.UserId == userId && t.OccurredAt >= periodFrom && t.OccurredAt <= periodTo)
        .GroupBy(_ => 1)
        .Select(g => new
        {
            Income = g.Sum(x => x.Type == "INCOME" ? x.Amount : 0m),
            Expense = g.Sum(x => x.Type == "EXPENSE" ? x.Amount : 0m)
        })
        .SingleOrDefaultAsync(cancellationToken);

    var income = incomeExpense?.Income ?? 0m;
    var expense = incomeExpense?.Expense ?? 0m;

    var baseBalance = await db.Accounts
        .Where(a => a.UserId == userId)
        .SumAsync(a => a.InitialBalance, cancellationToken);

    var netUpToPeriodTo = await db.Transactions
        .Where(t => t.UserId == userId && t.OccurredAt <= periodTo)
        .SumAsync(t => t.Type == "INCOME" ? t.Amount : -t.Amount, cancellationToken);

    var dto = new DashboardSummaryDto
    {
        PeriodFrom = periodFrom,
        PeriodTo = periodTo,
        TotalBalanceAtPeriodTo = baseBalance + netUpToPeriodTo,
        IncomeInPeriod = income,
        ExpenseInPeriod = expense,
        NetInPeriod = income - expense
    };

    return Results.Ok(dto);
});

app.MapGet("/api/transactions", async (
    MoneyBookDbContext db,
    long userId,
    string? type,
    string? q,
    DateTime? from,
    DateTime? to,
    int take,
    int skip,
    CancellationToken cancellationToken) =>
{
    if (userId <= 0) return Results.BadRequest("userId must be provided.");

    type = NormalizeType(type);
    if (!string.IsNullOrWhiteSpace(type) && type is not ("INCOME" or "EXPENSE"))
    {
        return Results.BadRequest("type must be either INCOME or EXPENSE.");
    }

    take = take <= 0 ? 200 : Math.Min(take, 500);
    skip = skip < 0 ? 0 : skip;

    var (periodFrom, periodTo) = (DateTime.MinValue, DateTime.MaxValue);
    if (from.HasValue || to.HasValue)
    {
        var normalized = NormalizePeriod(from, to);
        periodFrom = normalized.from;
        periodTo = normalized.to;
    }

    var query = db.Transactions
        .Where(t => t.UserId == userId)
        .Where(t => string.IsNullOrWhiteSpace(type) ? true : t.Type == type);

    if (!string.IsNullOrWhiteSpace(q))
    {
        var like = $"%{q.Trim()}%";
        query = query.Where(t =>
            (t.Memo != null && EF.Functions.Like(t.Memo, like)) ||
            EF.Functions.Like(t.Account!.Name, like) ||
            (t.CategoryId != null && t.Category != null && EF.Functions.Like(t.Category.Name, like)));
    }

    if (from.HasValue) query = query.Where(t => t.OccurredAt >= periodFrom);
    if (to.HasValue) query = query.Where(t => t.OccurredAt <= periodTo);

    var items = await query
        .OrderByDescending(t => t.OccurredAt)
        .Skip(skip)
        .Take(take)
        .Select(t => new TransactionDto
        {
            Id = t.Id,
            OccurredAt = t.OccurredAt,
            Type = t.Type,
            Amount = t.Amount,
            Memo = t.Memo,
            AccountName = t.Account!.Name,
            CategoryName = t.Category != null ? t.Category.Name : null
        })
        .ToListAsync(cancellationToken);

    return Results.Ok(items);
});

app.MapGet("/api/accounts", async (
    MoneyBookDbContext db,
    long userId,
    CancellationToken cancellationToken) =>
{
    if (userId <= 0) return Results.BadRequest("userId must be provided.");

    var accounts = await db.Accounts
        .Where(a => a.UserId == userId)
        .Select(a => new
        {
            a.Id,
            a.Name,
            a.Type,
            a.InitialBalance
        })
        .ToListAsync(cancellationToken);

    var netByAccount = await db.Transactions
        .Where(t => t.UserId == userId)
        .GroupBy(t => t.AccountId)
        .Select(g => new
        {
            AccountId = g.Key,
            Net = g.Sum(x => x.Type == "INCOME" ? x.Amount : -x.Amount)
        })
        .ToListAsync(cancellationToken);

    var netDict = netByAccount.ToDictionary(x => x.AccountId, x => x.Net);

    var dtos = accounts.Select(a => new AccountDto
    {
        Id = a.Id,
        Name = a.Name,
        Type = a.Type,
        InitialBalance = a.InitialBalance,
        Balance = a.InitialBalance + (netDict.TryGetValue(a.Id, out var net) ? net : 0m)
    }).ToList();

    return Results.Ok(dtos);
});

app.MapGet("/api/categories", async (
    MoneyBookDbContext db,
    long userId,
    string? type,
    CancellationToken cancellationToken) =>
{
    if (userId <= 0) return Results.BadRequest("userId must be provided.");

    type = NormalizeType(type);
    if (!string.IsNullOrWhiteSpace(type) && type is not ("INCOME" or "EXPENSE"))
    {
        return Results.BadRequest("type must be either INCOME or EXPENSE.");
    }

    var query = db.Categories
        .Where(c => c.UserId == userId)
        .Where(c => string.IsNullOrWhiteSpace(type) ? true : c.Type == type)
        .Select(c => new CategoryDto
        {
            Id = c.Id,
            Name = c.Name,
            Type = c.Type,
            Color = c.Color,
            Icon = c.Icon
        });

    var dtos = await query.ToListAsync(cancellationToken);
    return Results.Ok(dtos);
});

app.MapPost("/api/accounts", async (
    MoneyBookDbContext db,
    CreateAccountRequest req,
    ILoggerFactory loggerFactory,
    CancellationToken cancellationToken) =>
{
    var logger = loggerFactory.CreateLogger("MoneyBook.Api");

    await db.Database.EnsureCreatedAsync(cancellationToken);

    if (req.UserId <= 0) return Results.BadRequest("userId must be provided.");
    if (string.IsNullOrWhiteSpace(req.Name)) return Results.BadRequest("name must be provided.");
    if (string.IsNullOrWhiteSpace(req.Type)) return Results.BadRequest("type must be provided.");

    try
    {
        var entity = new Account
        {
            UserId = req.UserId,
            Name = req.Name.Trim(),
            Type = req.Type.Trim(),
            InitialBalance = req.InitialBalance,
        };

        db.Accounts.Add(entity);
        await db.SaveChangesAsync(cancellationToken);

        return Results.Ok(new { id = entity.Id });
    }
    catch (Exception ex)
    {
        logger.LogError(ex, "Failed to create account");
        return Results.Problem("Failed to create account", statusCode: 500);
    }
});

app.MapPost("/api/categories", async (
    MoneyBookDbContext db,
    CreateCategoryRequest req,
    ILoggerFactory loggerFactory,
    CancellationToken cancellationToken) =>
{
    var logger = loggerFactory.CreateLogger("MoneyBook.Api");

    await db.Database.EnsureCreatedAsync(cancellationToken);

    if (req.UserId <= 0) return Results.BadRequest("userId must be provided.");
    if (string.IsNullOrWhiteSpace(req.Name)) return Results.BadRequest("name must be provided.");
    var type = NormalizeType(req.Type);
    if (!string.IsNullOrWhiteSpace(type) && type is not ("INCOME" or "EXPENSE"))
    {
        return Results.BadRequest("type must be either INCOME or EXPENSE.");
    }

    try
    {
        var entity = new Category
        {
            UserId = req.UserId,
            Name = req.Name.Trim(),
            Type = type,
            Color = string.IsNullOrWhiteSpace(req.Color) ? null : req.Color.Trim(),
            Icon = string.IsNullOrWhiteSpace(req.Icon) ? null : req.Icon.Trim(),
        };

        db.Categories.Add(entity);
        await db.SaveChangesAsync(cancellationToken);

        return Results.Ok(new { id = entity.Id });
    }
    catch (Exception ex)
    {
        logger.LogError(ex, "Failed to create category");
        return Results.Problem("Failed to create category", statusCode: 500);
    }
});

app.MapPost("/api/transactions", async (
    MoneyBookDbContext db,
    CreateTransactionRequest req,
    ILoggerFactory loggerFactory,
    CancellationToken cancellationToken) =>
{
    var logger = loggerFactory.CreateLogger("MoneyBook.Api");

    await db.Database.EnsureCreatedAsync(cancellationToken);

    if (req.UserId <= 0) return Results.BadRequest("userId must be provided.");
    if (req.AccountId <= 0) return Results.BadRequest("accountId must be provided.");
    var type = NormalizeType(req.Type);
    if (!string.IsNullOrWhiteSpace(type) && type is not ("INCOME" or "EXPENSE"))
    {
        return Results.BadRequest("type must be either INCOME or EXPENSE.");
    }

    if (req.Amount <= 0) return Results.BadRequest("amount must be > 0.");

    try
    {
        var entity = new Transaction
        {
            UserId = req.UserId,
            AccountId = req.AccountId,
            CategoryId = req.CategoryId,
            Type = type,
            Amount = req.Amount,
            Memo = string.IsNullOrWhiteSpace(req.Memo) ? null : req.Memo.Trim(),
            OccurredAt = req.OccurredAt,
        };

        db.Transactions.Add(entity);
        await db.SaveChangesAsync(cancellationToken);

        return Results.Ok(new { id = entity.Id });
    }
    catch (Exception ex)
    {
        logger.LogError(ex, "Failed to create transaction");
        return Results.Problem("Failed to create transaction", statusCode: 500);
    }
});

app.MapGet("/api/dev/users/ensure", async (
    MoneyBookDbContext db,
    string? email,
    string? name,
    CancellationToken cancellationToken) =>
{
    // Development helper: if the DB is missing tables, create them from the current model.
    await db.Database.EnsureCreatedAsync(cancellationToken);

    email = string.IsNullOrWhiteSpace(email) ? "dev@moneybook.local" : email.Trim();
    name = string.IsNullOrWhiteSpace(name) ? "Dev User" : name.Trim();

    var user = await db.Users
        .SingleOrDefaultAsync(u => u.Email == email, cancellationToken);

    if (user != null)
    {
        return Results.Ok(new { id = user.Id });
    }

    user = new User
    {
        Email = email,
        PasswordHash = "dev-password-hash",
        Name = name,
        CreatedAt = DateTime.UtcNow,
        UpdatedAt = DateTime.UtcNow,
    };

    db.Users.Add(user);
    await db.SaveChangesAsync(cancellationToken);

    return Results.Ok(new { id = user.Id });
});

app.MapGet("/api/dev/dbinfo", async (MoneyBookDbContext db, CancellationToken cancellationToken) =>
{
    await db.Database.EnsureCreatedAsync(cancellationToken);

    var connection = db.Database.GetDbConnection();
    await connection.OpenAsync(cancellationToken);

    await using var cmd = connection.CreateCommand();
    cmd.CommandType = CommandType.Text;
    cmd.CommandText = "SELECT @@SERVERNAME AS ServerName, DB_NAME() AS DatabaseName;";

    string? serverName = null;
    string? databaseName = null;
    await using (var reader = await cmd.ExecuteReaderAsync(cancellationToken))
    {
        if (await reader.ReadAsync(cancellationToken))
        {
            serverName = reader["ServerName"]?.ToString();
            databaseName = reader["DatabaseName"]?.ToString();
        }
    }

    var users = await db.Users.CountAsync(cancellationToken);
    var accounts = await db.Accounts.CountAsync(cancellationToken);
    var categories = await db.Categories.CountAsync(cancellationToken);
    var transactions = await db.Transactions.CountAsync(cancellationToken);

    return Results.Ok(new
    {
        serverName,
        databaseName,
        counts = new { users, accounts, categories, transactions }
    });
});

app.Run();
