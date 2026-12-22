-- PL/pgSQL resolve todos os campos de NEW citados em uma condicao, mesmo quando a
-- primeira parte do AND e falsa. Os campos opcionais ficam em IFs aninhados para
-- que o trigger funcione em tabelas que nao possuem essas colunas.
create or replace function public.assert_same_professional()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  related_professional_id uuid;
begin
  if tg_table_name in ('client_events', 'client_notes', 'client_media', 'budgets', 'appointments', 'contracts', 'client_documents', 'conversations', 'customer_scores') then
    select professional_id into related_professional_id
    from public.clients
    where id = new.client_id;

    if related_professional_id is null or related_professional_id <> new.professional_id then
      raise exception 'Cliente fora do tenant atual.';
    end if;
  end if;

  if tg_table_name in ('client_notes', 'client_media', 'budgets', 'appointments', 'contracts', 'client_documents') then
    if new.event_id is not null then
      select professional_id into related_professional_id
      from public.client_events
      where id = new.event_id;

      if related_professional_id is null or related_professional_id <> new.professional_id then
        raise exception 'Evento fora do tenant atual.';
      end if;
    end if;
  end if;

  if tg_table_name = 'budget_items' then
    select professional_id into related_professional_id
    from public.budgets
    where id = new.budget_id;

    if related_professional_id is null or related_professional_id <> new.professional_id then
      raise exception 'Orcamento fora do tenant atual.';
    end if;

    if new.service_id is not null then
      select professional_id into related_professional_id
      from public.services
      where id = new.service_id;

      if related_professional_id is null or related_professional_id <> new.professional_id then
        raise exception 'Servico fora do tenant atual.';
      end if;
    end if;
  end if;

  if tg_table_name = 'contract_versions' then
    select professional_id into related_professional_id
    from public.contracts
    where id = new.contract_id;

    if related_professional_id is null or related_professional_id <> new.professional_id then
      raise exception 'Contrato fora do tenant atual.';
    end if;
  end if;

  if tg_table_name = 'messages' then
    select professional_id into related_professional_id
    from public.conversations
    where id = new.conversation_id;

    if related_professional_id is null or related_professional_id <> new.professional_id then
      raise exception 'Conversa fora do tenant atual.';
    end if;

    select professional_id into related_professional_id
    from public.clients
    where id = new.client_id;

    if related_professional_id is null or related_professional_id <> new.professional_id then
      raise exception 'Cliente da mensagem fora do tenant atual.';
    end if;
  end if;

  if tg_table_name = 'automation_rules' then
    if new.template_id is not null then
      select professional_id into related_professional_id
      from public.message_templates
      where id = new.template_id;

      if related_professional_id is null or related_professional_id <> new.professional_id then
        raise exception 'Template fora do tenant atual.';
      end if;
    end if;
  end if;

  if tg_table_name = 'notification_logs' then
    if new.client_id is not null then
      select professional_id into related_professional_id
      from public.clients
      where id = new.client_id;

      if related_professional_id is null or related_professional_id <> new.professional_id then
        raise exception 'Cliente do log fora do tenant atual.';
      end if;
    end if;

    if new.event_id is not null then
      select professional_id into related_professional_id
      from public.client_events
      where id = new.event_id;

      if related_professional_id is null or related_professional_id <> new.professional_id then
        raise exception 'Evento do log fora do tenant atual.';
      end if;
    end if;

    if new.message_id is not null then
      select professional_id into related_professional_id
      from public.messages
      where id = new.message_id;

      if related_professional_id is null or related_professional_id <> new.professional_id then
        raise exception 'Mensagem do log fora do tenant atual.';
      end if;
    end if;
  end if;

  return new;
end;
$$;
