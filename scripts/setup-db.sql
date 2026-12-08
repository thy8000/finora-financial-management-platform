-- Finora — banco de desenvolvimento local
--
-- Execute como superusuário (o postgres local pedirá a senha):
--   psql -U postgres -h localhost -p 5432 -f scripts/setup-db.sql
--
-- O script é idempotente: pode ser executado novamente sem erro.
-- A senha abaixo é exclusiva de desenvolvimento local e combina com o .env.example.

DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'finora') THEN
    CREATE ROLE finora LOGIN PASSWORD 'finora_dev_password';
  END IF;
END
$$;

-- Permite que `prisma migrate dev` crie o banco sombra local.
ALTER ROLE finora CREATEDB;

SELECT 'CREATE DATABASE finora_dev OWNER finora'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'finora_dev')\gexec

GRANT ALL PRIVILEGES ON DATABASE finora_dev TO finora;

\connect finora_dev

-- Garante que o schema público pertence ao usuário da aplicação.
ALTER SCHEMA public OWNER TO finora;
GRANT ALL ON SCHEMA public TO finora;
