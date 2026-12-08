-- Sequência de cobranças por organização.
-- O incremento é atômico dentro da transação de criação da Invoice.

ALTER TABLE "organizations"
  ADD COLUMN "invoiceSequence" INTEGER NOT NULL DEFAULT 0;
