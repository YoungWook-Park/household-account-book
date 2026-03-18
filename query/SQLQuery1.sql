-- 0. 데이터베이스 생성
IF DB_ID('MoneyBook') IS NULL
BEGIN
    CREATE DATABASE MoneyBook;
END
GO

-- 1. 이 데이터베이스 사용
USE MoneyBook;
GO

------------------------------------------------------------
-- 1) Users 테이블
------------------------------------------------------------
IF OBJECT_ID('dbo.Users', 'U') IS NOT NULL
    DROP TABLE dbo.Users;
GO

CREATE TABLE dbo.Users (
    Id            BIGINT        NOT NULL IDENTITY(1,1),
    Email         NVARCHAR(255) NOT NULL,
    PasswordHash  NVARCHAR(255) NOT NULL,
    Name          NVARCHAR(100) NOT NULL,
    CreatedAt     DATETIME2(0)  NOT NULL CONSTRAINT DF_Users_CreatedAt DEFAULT (SYSDATETIME()),
    UpdatedAt     DATETIME2(0)  NOT NULL CONSTRAINT DF_Users_UpdatedAt DEFAULT (SYSDATETIME()),
    CONSTRAINT PK_Users PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT UX_Users_Email UNIQUE (Email)
);
GO

------------------------------------------------------------
-- 2) Accounts 테이블
------------------------------------------------------------
IF OBJECT_ID('dbo.Accounts', 'U') IS NOT NULL
    DROP TABLE dbo.Accounts;
GO

CREATE TABLE dbo.Accounts (
    Id              BIGINT        NOT NULL IDENTITY(1,1),
    UserId          BIGINT        NOT NULL,
    Name            NVARCHAR(100) NOT NULL,   -- 예: '국민은행 주계좌'
    Type            NVARCHAR(50)  NOT NULL,   -- 예: 'BANK', 'CARD', 'CASH'
    InitialBalance  DECIMAL(15,2) NOT NULL CONSTRAINT DF_Accounts_InitialBalance DEFAULT (0.00),
    CreatedAt       DATETIME2(0)  NOT NULL CONSTRAINT DF_Accounts_CreatedAt DEFAULT (SYSDATETIME()),
    UpdatedAt       DATETIME2(0)  NOT NULL CONSTRAINT DF_Accounts_UpdatedAt DEFAULT (SYSDATETIME()),
    CONSTRAINT PK_Accounts PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT FK_Accounts_Users FOREIGN KEY (UserId)
        REFERENCES dbo.Users (Id)
        ON DELETE CASCADE
);
GO

CREATE INDEX IX_Accounts_UserId ON dbo.Accounts (UserId);
GO

------------------------------------------------------------
-- 3) Categories 테이블
------------------------------------------------------------
IF OBJECT_ID('dbo.Categories', 'U') IS NOT NULL
    DROP TABLE dbo.Categories;
GO

CREATE TABLE dbo.Categories (
    Id         BIGINT        NOT NULL IDENTITY(1,1),
    UserId     BIGINT        NOT NULL,
    Name       NVARCHAR(100) NOT NULL,   -- 예: '식비'
    Type       NVARCHAR(50)  NOT NULL,   -- 'INCOME' or 'EXPENSE'
    Color      NVARCHAR(20)  NULL,       -- 예: '#FF9900'
    Icon       NVARCHAR(50)  NULL,       -- 예: 'food', 'bus'
    CreatedAt  DATETIME2(0)  NOT NULL CONSTRAINT DF_Categories_CreatedAt DEFAULT (SYSDATETIME()),
    UpdatedAt  DATETIME2(0)  NOT NULL CONSTRAINT DF_Categories_UpdatedAt DEFAULT (SYSDATETIME()),
    CONSTRAINT PK_Categories PRIMARY KEY CLUSTERED (Id),
    CONSTRAINT FK_Categories_Users FOREIGN KEY (UserId)
        REFERENCES dbo.Users (Id)
        ON DELETE CASCADE
);
GO

CREATE INDEX IX_Categories_UserId ON dbo.Categories (UserId);
GO

------------------------------------------------------------
-- 4) Transactions 테이블
------------------------------------------------------------
IF OBJECT_ID('dbo.Transactions', 'U') IS NOT NULL
    DROP TABLE dbo.Transactions;
GO

CREATE TABLE dbo.Transactions (
    Id          BIGINT        NOT NULL IDENTITY(1,1),
    UserId      BIGINT        NOT NULL,
    AccountId   BIGINT        NOT NULL,
    CategoryId  BIGINT        NULL,          -- 미분류 허용
    Type        NVARCHAR(50)  NOT NULL,      -- 'INCOME' or 'EXPENSE'
    Amount      DECIMAL(15,2) NOT NULL,
    Memo        NVARCHAR(255) NULL,
    OccurredAt  DATETIME2(0)  NOT NULL,      -- 실제 거래 일시
    CreatedAt   DATETIME2(0)  NOT NULL CONSTRAINT DF_Transactions_CreatedAt DEFAULT (SYSDATETIME()),
    UpdatedAt   DATETIME2(0)  NOT NULL CONSTRAINT DF_Transactions_UpdatedAt DEFAULT (SYSDATETIME()),
    CONSTRAINT PK_Transactions PRIMARY KEY CLUSTERED (Id),
    -- Users 삭제 시 이 유저의 거래도 같이 삭제
    CONSTRAINT FK_Transactions_Users FOREIGN KEY (UserId)
        REFERENCES dbo.Users (Id)
        ON DELETE CASCADE,
    -- Accounts, Categories는 캐스케이드 없이 (기본 NO ACTION)
    CONSTRAINT FK_Transactions_Accounts FOREIGN KEY (AccountId)
        REFERENCES dbo.Accounts (Id),
    CONSTRAINT FK_Transactions_Categories FOREIGN KEY (CategoryId)
        REFERENCES dbo.Categories (Id)
);
GO

CREATE INDEX IX_Transactions_UserId      ON dbo.Transactions (UserId);
CREATE INDEX IX_Transactions_AccountId   ON dbo.Transactions (AccountId);
CREATE INDEX IX_Transactions_CategoryId  ON dbo.Transactions (CategoryId);
CREATE INDEX IX_Transactions_OccurredAt  ON dbo.Transactions (OccurredAt);
GO