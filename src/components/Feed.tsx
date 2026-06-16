import { useEffect, useRef, useState, useCallback } from "react";
import { supabase, type Post, type Profile } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Heart, MessageCircle, Share2, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface FeedProps {
  onOpenComments: (postId: string) => void;
  onOpenProfile: (userId: string) => void;
}

// Funções auxiliares para YouTube
const getYouTubeVideoId = (url: string): string | null => {
  const patterns = [
    /youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})/,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
    /youtube-nocookie\.com\/embed\/([a-zA-Z0-9_-]{11})/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
};

const isYouTubeUrl = (url: string): boolean => {
  return getYouTubeVideoId(url) !== null;
};

export function Feed({ onOpenComments, onOpenProfile }: FeedProps) {
  const { user } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(0);
  const [likedPosts, setLikedPosts] = useState<Set<string>>(new Set());
  const [visiblePosts, setVisiblePosts] = useState<Set<string>>(new Set());
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<Map<string, HTMLVideoElement>>(new Map());
  const iframeRefs = useRef<Map<string, HTMLIFrameElement>>(new Map());

  const POSTS_PER_PAGE = 5;

  const fetchPosts = useCallback(async (pageNum: number, append = false) => {
    try {
      const from = pageNum * POSTS_PER_PAGE;
      const to = from + POSTS_PER_PAGE - 1;

      let query = supabase
        .from("posts")
        .select("*, profiles:user_id (*)")
        .eq("status", "public")
        .order("created_at", { ascending: false })
        .range(from, to);

      const { data, error } = await query;
      if (error) throw error;

      const typedPosts = (data || []) as Post[];

      // Prioritize posts from followed users (client-side for now)
      if (user) {
        const { data: follows } = await supabase
          .from("follows")
          .select("following_id")
          .eq("follower_id", user.id);

        const followingIds = new Set((follows || []).map((f) => f.following_id));
        typedPosts.sort((a, b) => {
          const aFollowed = followingIds.has(a.user_id) ? 1 : 0;
          const bFollowed = followingIds.has(b.user_id) ? 1 : 0;
          return bFollowed - aFollowed;
        });
      }

      if (append) {
        setPosts((prev) => [...prev, ...typedPosts]);
      } else {
        setPosts(typedPosts);
      }
    } catch (error: any) {
      toast.error(error.message || "Erro ao carregar feed");
    }
  }, [user]);

  const fetchLikedPosts = useCallback(async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("likes")
      .select("post_id")
      .eq("user_id", user.id);
    if (!error && data) {
      setLikedPosts(new Set(data.map((l) => l.post_id)));
    }
  }, [user]);

  useEffect(() => {
    setLoading(true);
    fetchPosts(0).then(() => setLoading(false));
    fetchLikedPosts();
  }, [fetchPosts, fetchLikedPosts]);

  // Intersection Observer for autoplay and lazy loading
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const postId = entry.target.getAttribute("data-post-id");
          if (!postId) return;

          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            setVisiblePosts((prev) => new Set(prev).add(postId));
            
            // Play video if it's a direct video
            const video = videoRefs.current.get(postId);
            if (video) {
              video.play().catch(() => {});
            }
          } else {
            setVisiblePosts((prev) => {
              const next = new Set(prev);
              next.delete(postId);
              return next;
            });
            
            // Pause video if it's a direct video
            const video = videoRefs.current.get(postId);
            if (video) {
              video.pause();
              video.currentTime = 0;
            }
          }
        });
      },
      { threshold: [0, 0.6, 1] }
    );

    // Observe all post containers
    const container = containerRef.current;
    if (container) {
      container.querySelectorAll("[data-post-id]").forEach((el) => {
        observer.observe(el);
      });
    }

    return () => observer.disconnect();
  }, [posts]);

  // Infinite scroll
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleScroll = () => {
      if (
        container.scrollTop + container.clientHeight >= container.scrollHeight - 500 &&
        !loadingMore &&
        posts.length >= (page + 1) * POSTS_PER_PAGE
      ) {
        setLoadingMore(true);
        const nextPage = page + 1;
        fetchPosts(nextPage, true).then(() => {
          setPage(nextPage);
          setLoadingMore(false);
        });
      }
    };

    container.addEventListener("scroll", handleScroll);
    return () => container.removeEventListener("scroll", handleScroll);
  }, [fetchPosts, loadingMore, page, posts.length]);

  const handleLike = async (postId: string) => {
    if (!user) {
      toast.error("Faça login para curtir");
      return;
    }

    const isLiked = likedPosts.has(postId);
    try {
      if (isLiked) {
        const { error } = await supabase
          .from("likes")
          .delete()
          .eq("post_id", postId)
          .eq("user_id", user.id);
        if (error) throw error;
        setLikedPosts((prev) => {
          const next = new Set(prev);
          next.delete(postId);
          return next;
        });
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId ? { ...p, likes_count: Math.max(0, p.likes_count - 1) } : p
          )
        );
      } else {
        const { error } = await supabase
          .from("likes")
          .insert({ post_id: postId, user_id: user.id });
        if (error) throw error;
        setLikedPosts((prev) => new Set(prev).add(postId));
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId ? { ...p, likes_count: p.likes_count + 1 } : p
          )
        );
        toast.success("Curtida adicionada");
      }
    } catch (error: any) {
      toast.error(error.message || "Erro ao curtir");
    }
  };

  const getAvatarUrl = (profile?: Profile | null) => {
    if (!profile?.avatar_url) return undefined;
    return profile.avatar_url;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        <Loader2 className="w-10 h-10 animate-spin text-memeflow-purple" />
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-4rem)] text-center px-4">
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-memeflow-purple to-memeflow-pink flex items-center justify-center mb-4">
          <Share2 className="w-10 h-10 text-white" />
        </div>
        <h3 className="text-xl font-bold text-foreground mb-2">Nenhum meme ainda</h3>
        <p className="opacity-60 max-w-sm">
          Seja o primeiro a compartilhar um vídeo engraçado no MemeFlow!
        </p>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="max-w-md mx-auto snap-y snap-mandatory overflow-y-auto h-[calc(100vh-4rem-5rem)] md:h-[calc(100vh-4rem-2rem)] scroll-smooth">
      {posts.map((post) => (
        <div
          key={post.id}
          data-post-id={post.id}
          className="relative h-[calc(100vh-4rem-5rem)] md:h-[calc(100vh-4rem-2rem)] snap-start snap-always"
        >
          <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/60 z-10 pointer-events-none" />

          {/* Video or YouTube Embed */}
          {isYouTubeUrl(post.video_url) ? (
            <iframe
              ref={(el) => {
                if (el) iframeRefs.current.set(post.id, el);
              }}
              width="100%"
              height="100%"
              src={`https://www.youtube.com/embed/${getYouTubeVideoId(post.video_url)}?${visiblePosts.has(post.id) ? "autoplay=1" : "autoplay=0"}&mute=1&controls=1`}
              title={post.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              loading="lazy"
              className="w-full h-full object-contain"
            />
          ) : (
            <video
              ref={(el) => {
                if (el) videoRefs.current.set(post.id, el);
              }}
              src={post.video_url}
              poster={post.thumbnail_url || undefined}
              loop
              muted
              playsInline
              crossOrigin="anonymous"
              preload="none"
              className="w-full h-full object-contain bg-black"
              onClick={(e) => {
                const video = e.currentTarget;
                if (video.paused) video.play();
                else video.pause();
              }}
              onError={(e) => {
                console.error("Erro ao carregar vídeo:", post.video_url);
                toast.error("Erro ao carregar vídeo");
              }}
            />
          )}

          {/* Right Actions */}
          <div className="absolute right-4 bottom-24 z-20 flex flex-col items-center gap-4">
            <button
              onClick={() => handleLike(post.id)}
              className="flex flex-col items-center gap-1 group"
            >
              <div
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                  likedPosts.has(post.id)
                    ? "bg-memeflow-pink text-white scale-110"
                    : "bg-white/10 backdrop-blur-sm text-white hover:bg-white/20"
                }`}
              >
                <Heart
                  className={`w-6 h-6 ${likedPosts.has(post.id) ? "fill-current" : ""}`}
                />
              </div>
              <span className="text-xs font-semibold text-white drop-shadow-lg">
                {post.likes_count}
              </span>
            </button>

            <button
              onClick={() => onOpenComments(post.id)}
              className="flex flex-col items-center gap-1"
            >
              <div className="w-12 h-12 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center text-white hover:bg-white/20 transition-all">
                <MessageCircle className="w-6 h-6" />
              </div>
              <span className="text-xs font-semibold text-white drop-shadow-lg">
                {post.comments_count}
              </span>
            </button>

            <button className="flex flex-col items-center gap-1">
              <div className="w-12 h-12 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center text-white hover:bg-white/20 transition-all">
                <Share2 className="w-6 h-6" />
              </div>
            </button>
          </div>

          {/* Bottom Info */}
          <div className="absolute left-4 right-20 bottom-20 z-20 text-white">
            <button
              onClick={() => onOpenProfile(post.user_id)}
              className="flex items-center gap-2 mb-3 group"
            >
              <Avatar className="w-10 h-10 border-2 border-white/30">
                <AvatarImage src={getAvatarUrl(post.profiles)} />
                <AvatarFallback className="text-xs">
                  {post.profiles?.username?.slice(0, 2).toUpperCase() || "U"}
                </AvatarFallback>
              </Avatar>
              <div className="text-left">
                <p className="font-bold text-sm drop-shadow-lg group-hover:text-memeflow-pink transition-colors">
                  @{post.profiles?.username || "usuário"}
                </p>
                <p className="text-xs text-white opacity-80 drop-shadow-md">{post.category}</p>
              </div>
            </button>
            <h3 className="font-bold text-lg drop-shadow-lg mb-1 text-white">{post.title}</h3>
            {post.description && (
              <p className="text-sm text-white opacity-90 drop-shadow-md line-clamp-2">
                {post.description}
              </p>
            )}
          </div>
        </div>
      ))}

      {loadingMore && (
        <div className="flex justify-center py-6">
          <Loader2 className="w-8 h-8 animate-spin text-memeflow-purple" />
        </div>
      )}
    </div>
  );
}
