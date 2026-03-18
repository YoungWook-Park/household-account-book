using Microsoft.EntityFrameworkCore;
using MoneyBook.Api.Entities;

namespace MoneyBook.Api.Data;

public class MoneyBookDbContext : DbContext
{
  public MoneyBookDbContext(DbContextOptions<MoneyBookDbContext> options)
    : base(options)
  {
  }

  public DbSet<User> Users => Set<User>();
  public DbSet<Account> Accounts => Set<Account>();
  public DbSet<Category> Categories => Set<Category>();
  public DbSet<Transaction> Transactions => Set<Transaction>();

  protected override void OnModelCreating(ModelBuilder modelBuilder)
  {
    base.OnModelCreating(modelBuilder);

    modelBuilder.Entity<User>(entity =>
    {
      entity.ToTable("Users", "dbo");
      entity.HasKey(e => e.Id);

      entity.Property(e => e.Email).HasMaxLength(255).IsRequired();
      entity.Property(e => e.PasswordHash).HasMaxLength(255).IsRequired();
      entity.Property(e => e.Name).HasMaxLength(100).IsRequired();

      entity.HasIndex(e => e.Email).IsUnique();

      entity.Property(e => e.CreatedAt).HasDefaultValueSql("SYSDATETIME()").ValueGeneratedOnAdd();
      entity.Property(e => e.UpdatedAt).HasDefaultValueSql("SYSDATETIME()").ValueGeneratedOnAdd();

      entity.HasMany(e => e.Accounts).WithOne(e => e.User).HasForeignKey(e => e.UserId)
        .OnDelete(DeleteBehavior.Cascade);
      entity.HasMany(e => e.Categories).WithOne(e => e.User).HasForeignKey(e => e.UserId)
        .OnDelete(DeleteBehavior.Cascade);
      entity.HasMany(e => e.Transactions).WithOne(e => e.User).HasForeignKey(e => e.UserId)
        .OnDelete(DeleteBehavior.Cascade);
    });

    modelBuilder.Entity<Account>(entity =>
    {
      entity.ToTable("Accounts", "dbo");
      entity.HasKey(e => e.Id);

      entity.Property(e => e.Name).HasMaxLength(100).IsRequired();
      entity.Property(e => e.Type).HasMaxLength(50).IsRequired();
      entity.Property(e => e.InitialBalance).HasColumnType("decimal(15,2)").IsRequired();

      entity.Property(e => e.CreatedAt).HasDefaultValueSql("SYSDATETIME()").ValueGeneratedOnAdd();
      entity.Property(e => e.UpdatedAt).HasDefaultValueSql("SYSDATETIME()").ValueGeneratedOnAdd();

      entity.HasIndex(e => e.UserId);
    });

    modelBuilder.Entity<Category>(entity =>
    {
      entity.ToTable("Categories", "dbo");
      entity.HasKey(e => e.Id);

      entity.Property(e => e.Name).HasMaxLength(100).IsRequired();
      entity.Property(e => e.Type).HasMaxLength(50).IsRequired();
      entity.Property(e => e.Color).HasMaxLength(20);
      entity.Property(e => e.Icon).HasMaxLength(50);

      entity.Property(e => e.CreatedAt).HasDefaultValueSql("SYSDATETIME()").ValueGeneratedOnAdd();
      entity.Property(e => e.UpdatedAt).HasDefaultValueSql("SYSDATETIME()").ValueGeneratedOnAdd();

      entity.HasIndex(e => e.UserId);
    });

    modelBuilder.Entity<Transaction>(entity =>
    {
      entity.ToTable("Transactions", "dbo");
      entity.HasKey(e => e.Id);

      entity.Property(e => e.Type).HasMaxLength(50).IsRequired();
      entity.Property(e => e.Amount).HasColumnType("decimal(15,2)").IsRequired();
      entity.Property(e => e.Memo).HasMaxLength(255);

      entity.Property(e => e.OccurredAt).IsRequired();
      entity.Property(e => e.CreatedAt).HasDefaultValueSql("SYSDATETIME()").ValueGeneratedOnAdd();
      entity.Property(e => e.UpdatedAt).HasDefaultValueSql("SYSDATETIME()").ValueGeneratedOnAdd();

      entity.HasIndex(e => e.UserId);
      entity.HasIndex(e => e.AccountId);
      entity.HasIndex(e => e.CategoryId);
      entity.HasIndex(e => e.OccurredAt);

      entity.HasOne(e => e.User)
        .WithMany(e => e.Transactions)
        .HasForeignKey(e => e.UserId)
        .OnDelete(DeleteBehavior.Cascade);

      entity.HasOne(e => e.Account)
        .WithMany(e => e.Transactions)
        .HasForeignKey(e => e.AccountId)
        .OnDelete(DeleteBehavior.Restrict);

      entity.HasOne(e => e.Category)
        .WithMany(e => e.Transactions)
        .HasForeignKey(e => e.CategoryId)
        .OnDelete(DeleteBehavior.Restrict);
    });
  }
}

