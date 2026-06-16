-- Script para remover posts com URLs de vídeo inválidas (YouTube, etc)
-- Esses posts aparecem pretos porque não são URLs diretas de vídeo

-- Identifica posts com URLs problemáticas
SELECT id, title, video_url FROM posts 
WHERE video_url LIKE '%youtube.com%' 
   OR video_url LIKE '%youtu.be%'
   OR video_url LIKE '%vimeo.com%'
   OR video_url NOT LIKE '%.mp4'
   AND video_url NOT LIKE '%.webm'
   AND video_url NOT LIKE '%.ogg'
   AND video_url NOT LIKE '%.mov'
   AND video_url NOT LIKE '%.avi'
   AND video_url NOT LIKE '%.mkv';

-- Se quiser deletar esses posts, execute:
-- DELETE FROM posts 
-- WHERE video_url LIKE '%youtube.com%' 
--    OR video_url LIKE '%youtu.be%'
--    OR video_url LIKE '%vimeo.com%';

-- PASSO A PASSO:
-- 1. Vá para https://supabase.com/dashboard/project/fkddqezqfvfkbbmpvkor/sql/new
-- 2. Execute o SELECT acima para IDENTIFICAR os posts (NÃO delete ainda)
-- 3. Se os resultados forem posts de teste/antigos que deseja remover, execute o DELETE
-- 4. Para novos posts, use APENAS:
--    - Upload direto de arquivo (recomendado)
--    - URLs diretas de vídeo (exemplo.com/video.mp4)
--    - NÃO use URLs do YouTube, Vimeo ou outros serviços de streaming
