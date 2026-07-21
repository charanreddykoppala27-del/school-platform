-- ============================================================================
-- AI tutor: one persistent chat thread per student per class. All writes go
-- through add_tutor_message() (SECURITY DEFINER) -- there is no insert policy
-- on tutor_messages for any client role -- so a student can never forge a
-- fake "assistant" reply in their own history. That matters because
-- teachers/admins can read tutor conversations for safety oversight, and a
-- forged assistant message would let a student fabricate what the AI said.
-- Run after 0001-0005.
-- ============================================================================

create table tutor_conversations (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles(id) on delete cascade,
  class_id uuid not null references classes(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (student_id, class_id)
);
comment on table tutor_conversations is 'One persistent AI-tutor chat thread per student per class.';

create table tutor_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references tutor_conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);
comment on table tutor_messages is 'One message (student question or Claude reply) in a tutor conversation.';

create index tutor_messages_conversation_created_idx on tutor_messages (conversation_id, created_at);

alter table tutor_conversations enable row level security;
alter table tutor_messages enable row level security;

-- A student sees their own conversations; a teacher sees conversations for
-- classes they teach; an admin sees conversations at their own school --
-- all read-only oversight, matching "safe for minors" review expectations.
create policy tutor_conversations_select on tutor_conversations for select
  using (
    student_id = auth.uid()
    or public.is_teacher_of_class(class_id)
    or exists (
      select 1 from classes c
      where c.id = tutor_conversations.class_id
        and public.is_admin()
        and c.school_id = public.current_school_id()
    )
  );

create policy tutor_conversations_student_insert on tutor_conversations for insert
  with check (student_id = auth.uid() and public.is_enrolled_in_class(class_id));

create policy tutor_messages_select on tutor_messages for select
  using (
    exists (
      select 1 from tutor_conversations tc
      where tc.id = tutor_messages.conversation_id
        and (
          tc.student_id = auth.uid()
          or public.is_teacher_of_class(tc.class_id)
          or exists (
            select 1 from classes c
            where c.id = tc.class_id
              and public.is_admin()
              and c.school_id = public.current_school_id()
          )
        )
    )
  );

-- No insert/update/delete policy on tutor_messages for any client role --
-- every write goes through this function, which verifies the caller owns
-- the conversation before bypassing RLS to insert.
create or replace function public.add_tutor_message(
  p_conversation_id uuid,
  p_role text,
  p_content text
)
returns tutor_messages
language plpgsql security definer set search_path = public as $$
declare
  v_conversation tutor_conversations;
  v_message tutor_messages;
begin
  select * into v_conversation from tutor_conversations where id = p_conversation_id;
  if v_conversation.id is null or v_conversation.student_id != auth.uid() then
    raise exception 'Not authorized.';
  end if;
  if p_role not in ('user', 'assistant') then
    raise exception 'Invalid role.';
  end if;

  insert into tutor_messages (conversation_id, role, content)
  values (p_conversation_id, p_role, p_content)
  returning * into v_message;

  return v_message;
end;
$$;
