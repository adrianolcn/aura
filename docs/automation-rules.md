# Automation Rules

## Scheduler real

Workflow:

- [/.github/workflows/automation-dispatch-schedule.yml](C:/dev/aura/.github/workflows/automation-dispatch-schedule.yml)

Secrets:

- `AURA_AUTOMATION_DISPATCH_URL`
- `AUTOMATION_JOB_SECRET`

## Auditoria

Cada rodada cria:

- `automation_dispatch_runs`
- `integration_logs` com `log_type = scheduler`
- `notification_logs` por tentativa elegível

## Reprocessamento

- use execução manual por cliente quando necessário
- gere nova `execution_key`
- revise `notification_logs` e `dispatchRuns` antes de reenfileirar

## Data e hora nas mensagens

- `appointment_date`, `appointment_time`, `event_date` e `event_time` saem no fuso de `professionals.timezone`
- sem fuso ou com valor inválido, vale `America/Sao_Paulo`

## Regras operacionais

- `appointment_confirmation`
- `appointment_reminder`
- `same_day_reminder`
- `trial_reminder`
- `day_before_guidance`
- `follow_up`

Quem fica de fora:

- lembretes com offset negativo e `appointment_confirmation` não saem depois do início do atendimento ou evento
- cancelados e faltas não recebem mensagem, a não ser que a regra peça esse status em `payload.status`
