# Backup e recuperação

## Objetivo

Garantir que dados financeiros possam ser restaurados em caso de falha humana,
erro de deploy, corrupção ou incidente no provedor.

## Política sugerida

| Item                 | Valor inicial                                            |
| -------------------- | -------------------------------------------------------- |
| Frequência           | diária                                                   |
| Retenção             | 7 diários + 4 semanais                                   |
| Armazenamento        | bucket privado, criptografado, fora do provedor do banco |
| Teste de restauração | trimestral                                               |
| RPO                  | até 24 horas                                             |
| RTO                  | até 4 horas                                              |

Ajuste os valores conforme criticidade e custo.

## Backup local (Windows)

Com `DATABASE_URL` definida no ambiente:

```powershell
npm run db:backup
```

Ou diretamente:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/backup-db.ps1 `
  -DatabaseUrl "postgresql://usuario:senha@host:5432/finora" `
  -OutputDir ".\backups"
```

O arquivo é criado em formato custom (`pg_dump --format=custom`).

## Backup em Linux/CI

```bash
pg_dump --format=custom --no-owner \
  --file "backups/finora-$(date +%Y%m%d-%H%M%S).dump" \
  "$DATABASE_URL"
```

## Restauração

> **Atenção:** o script usa `--clean --if-exists` e remove objetos existentes no
> banco de destino. Nunca aponte para produção sem confirmação.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/restore-db.ps1 `
  -File ".\backups\finora-20261208-120000.dump" `
  -DatabaseUrl "postgresql://usuario:senha@host:5432/finora_restore"
```

Depois da restauração:

```bash
npm run db:deploy
npm run db:generate
curl http://localhost:3000/api/health
```

## Verificação de integridade

- Login com a conta demo ou uma conta de teste.
- Conferir contagem de organizações, transações, cobranças e pagamentos.
- Confirmar que saldos e relatórios carregam.
- Validar que migrations pendentes estão aplicadas.

## Segurança dos backups

- Não versionar backups (`.gitignore` já ignora `/backups/`).
- Criptografar antes de enviar para armazenamento externo.
- Restringir acesso ao bucket e usar credenciais de curta duração.
- Nunca incluir `.env` ou chaves no mesmo local do backup.
- Testar restauração em banco separado antes de considerar o backup válido.
