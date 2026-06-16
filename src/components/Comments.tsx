import { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { supabase, type Comment, type Post } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Loader2, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface CommentsProps {
  postId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function Comments({ postId, open, onOpenChange }: CommentsProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const fetchComments = useCallback(async () => {
    if (!postId) return;
    setLoading(true);
    try {
      const { data: postData, error: postError } = await supabase
        .from("posts")
        .select("*, profiles:user_id (*)")
        .eq("id", postId)
        .single();
      if (postError) throw postError;
      setPost(postData as Post);

      const { data, error } = await supabase
        .from("comments")
        .select("*, profiles:user_id (*)")
        .eq("post_id", postId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      setComments((data || []) as Comment[]);
    } catch (error: any) {
      toast.error(error.message || "Erro ao carregar comentários");
    } finally {
      setLoading(false);
    }
  }, [postId]);

  useEffect(() => {
    if (open && postId) {
      fetchComments();
    }
  }, [open, postId, fetchComments]);

  useEffect(() => {
    if (!postId) return;
    const channel = supabase
      .channel(`comments:${postId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "comments", filter: `post_id=eq.${postId}` },
        async (payload) => {
          const { data } = await supabase
            .from("comments")
            .select("*, profiles:user_id (*)")
            .eq("id", payload.new.id)
            .single();
          if (data) {
            setComments((prev) => [...prev, data as Comment]);
          }
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [postId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !postId || !newComment.trim()) return;
    setSending(true);
    try {
      const { error } = await supabase.from("comments").insert({
        post_id: postId,
        user_id: user.id,
        content: newComment.trim(),
      });
      if (error) throw error;
      setNewComment("");
      toast.success("Comentário adicionado");
    } catch (error: any) {
      toast.error(error.message || "Erro ao comentar");
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    try {
      const { error } = await supabase.from("comments").delete().eq("id", commentId);
      if (error) throw error;
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      toast.success("Comentário excluído");
    } catch (error: any) {
      toast.error(error.message || "Erro ao excluir comentário");
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] flex flex-col p-0 gap-0">
        <DialogHeader className="p-6 pb-4 border-b border-border">
          <DialogTitle className="flex items-center gap-2">
            Comentários
            {post && <span className="text-sm font-normal opacity-60">({post.comments_count})</span>}
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex-1 flex items-center justify-center p-8">
            <Loader2 className="w-8 h-8 animate-spin text-memeflow-purple" />
          </div>
        ) : (
          <>
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 max-h-[50vh]">
              {comments.length === 0 ? (
                <div className="text-center py-8">
                  <p className="opacity-60">Nenhum comentário ainda</p>
                  <p className="text-sm opacity-40">Seja o primeiro a comentar!</p>
                </div>
              ) : (
                comments.map((comment) => (
                  <div key={comment.id} className="flex gap-3 group">
                    <button
                      onClick={() => {
                        onOpenChange(false);
                        navigate(`/profile/${comment.user_id}`);
                      }}
                      className="shrink-0 hover:opacity-80 transition-opacity"
                    >
                      <Avatar className="w-9 h-9">
                        <AvatarImage src={comment.profiles?.avatar_url || undefined} />
                        <AvatarFallback className="text-xs">
                          {comment.profiles?.username?.slice(0, 2).toUpperCase() || "U"}
                        </AvatarFallback>
                      </Avatar>
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="bg-muted/50 rounded-2xl rounded-tl-none px-4 py-2.5">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <button
                            onClick={() => {
                              onOpenChange(false);
                              navigate(`/profile/${comment.user_id}`);
                            }}
                            className="font-semibold text-sm text-white truncate hover:opacity-80 transition-opacity text-left"
                          >
                            @{comment.profiles?.username || "usuário"}
                          </button>
                          <span className="text-xs opacity-40 shrink-0">
                            {formatDate(comment.created_at)}
                          </span>
                        </div>
                        <p className="text-sm text-foreground opacity-90 whitespace-pre-wrap">
                          {comment.content}
                        </p>
                      </div>
                    </div>
                    {user?.id === comment.user_id && (
                      <button
                        onClick={() => handleDelete(comment.id)}
                        className="opacity-0 group-hover:opacity-100 p-2 text-white/40 hover:text-red-400 transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>

            {user && (
              <form onSubmit={handleSubmit} className="p-4 border-t border-border">
                <div className="flex gap-3">
                  <Textarea
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Adicione um comentário..."
                    className="min-h-[60px] flex-1 resize-none"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSubmit(e);
                      }
                    }}
                  />
                  <Button
                    type="submit"
                    size="icon"
                    className="h-[60px] w-12 shrink-0"
                    disabled={sending || !newComment.trim()}
                  >
                    {sending ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Send className="w-5 h-5" />
                    )}
                  </Button>
                </div>
              </form>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
