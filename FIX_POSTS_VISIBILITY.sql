-- IMPORTANTE: Execute este script no Supabase SQL Editor
-- https://supabase.com/dashboard/project/fkddqezqfvfkbbmpvkor/sql/new

-- Este script corrige o problema de posts privados e em rascunho não aparecerem
-- O problema era que a política RLS só permitia ver posts públicos

-- Primeiro, remova a política antiga (se existir)
DROP POLICY IF EXISTS "Users can view their own posts" ON posts;

-- Agora crie a nova política que permite os usuários ver seus próprios posts
-- independentemente do status (público, privado ou rascunho)
CREATE POLICY "Users can view their own posts" ON posts
  FOR SELECT USING (auth.uid() = user_id);

-- Pronto! Agora você poderá ver todos os seus posts (públicos, privados e em rascunho)
-- Os outros usuários continuarão vendo apenas posts públicos
