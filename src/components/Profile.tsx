import { useEffect, useState, useCallback } from "react";
import { useParams } from "react-router-dom";
import { supabase, type Profile as ProfileType, type Post } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Loader2, Edit, Trash2, Users, FileVideo, Upload, MessageSquare } from "lucide-react";
import { toast } from "sonner";

interface ProfileProps {
  userId?: string;
  onOpenComments: (postId: string) => void;
  onPostCreated: () => void;
  onStartChat?: (userId: string) => void;
}

const humorStyles = [
  { value: "Sarcástico", label: "Sarcástico" },
  { value: "Absurdo", label: "Absurdo" },
  { value: "Situacional", label: "Situacional" },
  { value: "Trocação", label: "Trocação" },
];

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

export function Profile({ userId, onOpenComments, onStartChat }: ProfileProps) {
  const { user: currentUser, updateProfile } = useAuth();
  const { userId: urlUserId } = useParams<{ userId: string }>();
  const [profile, setProfile] = useState<ProfileType | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [editOpen, setEditOpen] = useState(false);
  const [deletePostId, setDeletePostId] = useState<string | null>(null);
  const [editPost, setEditPost] = useState<Post | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [showFollowers, setShowFollowers] = useState(false);
  const [showFollowing, setShowFollowing] = useState(false);
  const [followers, setFollowers] = useState<ProfileType[]>([]);
  const [following, setFollowing] = useState<ProfileType[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"all" | "public" | "private" | "draft">("all");

  const targetUserId = urlUserId || userId || currentUser?.id;
  const isOwnProfile = targetUserId === currentUser?.id;

  const fetchProfile = useCallback(async () => {
    if (!targetUserId) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", targetUserId)
        .single();
      if (error) throw error;
      setProfile(data as ProfileType);

      const { data: postsData, error: postsError } = await supabase
        .from("posts")
        .select("*")
        .eq("user_id", targetUserId)
        .order("created_at", { ascending: false });
      if (postsError) throw postsError;
      setPosts((postsData || []) as Post[]);

      const { count: followers } = await supabase
        .from("follows")
        .select("*", { count: "exact", head: true })
        .eq("following_id", targetUserId);
      setFollowersCount(followers || 0);

      const { count: following } = await supabase
        .from("follows")
        .select("*", { count: "exact", head: true })
        .eq("follower_id", targetUserId);
      setFollowingCount(following || 0);

      if (!isOwnProfile && currentUser) {
        const { data: followData } = await supabase
          .from("follows")
          .select("id")
          .eq("follower_id", currentUser.id)
          .eq("following_id", targetUserId)
          .single();
        setIsFollowing(!!followData);
      }
    } catch (error: any) {
      toast.error(error.message || "Erro ao carregar perfil");
    } finally {
      setLoading(false);
    }
  }, [targetUserId, currentUser, isOwnProfile]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const fetchFollowers = async () => {
    if (!targetUserId) return;
    setLoadingList(true);
    try {
      const { data, error } = await supabase
        .from("follows")
        .select("follower:follower_id(*)")
        .eq("following_id", targetUserId);
      if (error) throw error;
      setFollowers(
        (data || [])
          .map((f: any) => f.follower)
          .filter((f: any) => f)
      );
    } catch (error: any) {
      toast.error(error.message || "Erro ao carregar seguidores");
    } finally {
      setLoadingList(false);
    }
  };

  const fetchFollowing = async () => {
    if (!targetUserId) return;
    setLoadingList(true);
    try {
      const { data, error } = await supabase
        .from("follows")
        .select("following:following_id(*)")
        .eq("follower_id", targetUserId);
      if (error) throw error;
      setFollowing(
        (data || [])
          .map((f: any) => f.following)
          .filter((f: any) => f)
      );
    } catch (error: any) {
      toast.error(error.message || "Erro ao carregar seguindo");
    } finally {
      setLoadingList(false);
    }
  };

  const handleOpenFollowers = async () => {
    setShowFollowers(true);
    await fetchFollowers();
  };

  const handleOpenFollowing = async () => {
    setShowFollowing(true);
    await fetchFollowing();
  };

  const getFilteredPosts = () => {
    if (statusFilter === "all") return posts;
    return posts.filter((post) => post.status === statusFilter);
  };

  const filteredPosts = getFilteredPosts();

  const handleFollow = async () => {
    if (!currentUser || !targetUserId || isOwnProfile) return;
    try {
      if (isFollowing) {
        const { error } = await supabase
          .from("follows")
          .delete()
          .eq("follower_id", currentUser.id)
          .eq("following_id", targetUserId);
        if (error) throw error;
        setIsFollowing(false);
        setFollowersCount((c) => Math.max(0, c - 1));
        toast.success("Você deixou de seguir");
      } else {
        const { error } = await supabase.from("follows").insert({
          follower_id: currentUser.id,
          following_id: targetUserId,
        });
        if (error) throw error;
        setIsFollowing(true);
        setFollowersCount((c) => c + 1);
        toast.success("Você seguiu este usuário");
      }
    } catch (error: any) {
      toast.error(error.message || "Erro ao seguir");
    }
  };

  const handleDeletePost = async () => {
    if (!deletePostId) return;
    try {
      const { error } = await supabase.from("posts").delete().eq("id", deletePostId);
      if (error) throw error;
      setPosts((prev) => prev.filter((p) => p.id !== deletePostId));
      toast.success("Post excluído com sucesso");
    } catch (error: any) {
      toast.error(error.message || "Erro ao excluir post");
    } finally {
      setDeletePostId(null);
    }
  };

  const handleUpdatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editPost) return;
    try {
      const { error } = await supabase
        .from("posts")
        .update({
          title: editPost.title,
          description: editPost.description,
          category: editPost.category,
          status: editPost.status,
        })
        .eq("id", editPost.id);
      if (error) throw error;
      setPosts((prev) =>
        prev.map((p) => (p.id === editPost.id ? { ...p, ...editPost } : p))
      );
      toast.success("Post atualizado com sucesso");
      setEditPost(null);
    } catch (error: any) {
      toast.error(error.message || "Erro ao atualizar post");
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentUser) return;
    setUploadingAvatar(true);
    try {
      const path = `public/avatars/${currentUser.id}/avatar.jpg`;
      const { error, data } = await supabase.storage.from("avatars").upload(path, file, {
        upsert: true,
      });
      if (error) throw error;
      const { data: publicUrl } = supabase.storage.from("avatars").getPublicUrl(data.path);
      await updateProfile({ avatar_url: publicUrl.publicUrl });
      fetchProfile();
      toast.success("Avatar atualizado");
    } catch (error: any) {
      toast.error(error.message || "Erro ao atualizar avatar");
    } finally {
      setUploadingAvatar(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        <Loader2 className="w-10 h-10 animate-spin text-memeflow-purple" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
        <p className="opacity-60">Perfil não encontrado</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-4 pb-24">
      <div className="bg-card/50 backdrop-blur-sm border border-border rounded-3xl p-6 mb-6">
        <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
          <div className="relative group">
            <Avatar className="w-28 h-28 md:w-36 md:h-36">
              <AvatarImage src={profile.avatar_url || undefined} />
              <AvatarFallback className="text-2xl">
                {profile.username.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            {isOwnProfile && (
              <label className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity">
                {uploadingAvatar ? (
                  <Loader2 className="w-6 h-6 animate-spin text-white" />
                ) : (
                  <Upload className="w-6 h-6 text-white" />
                )}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarUpload}
                  disabled={uploadingAvatar}
                />
              </label>
            )}
          </div>

          <div className="flex-1 text-center md:text-left">
            <h1 className="text-2xl md:text-3xl font-black text-foreground mb-1">
              @{profile.username}
            </h1>
            <p className="text-lg text-foreground opacity-80 mb-2">{profile.full_name}</p>
            <p className="opacity-60 mb-4 max-w-md">{profile.bio || "Sem bio"}</p>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 mb-4">
              <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5">
                <FileVideo className="w-4 h-4 text-memeflow-pink" />
                <span className="font-bold text-foreground">{profile.posts_count}</span>
                <span className="opacity-60 text-sm">posts</span>
              </div>
              <button
                onClick={handleOpenFollowers}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Users className="w-4 h-4 text-memeflow-purple" />
                <span className="font-bold text-foreground">{followersCount}</span>
                <span className="opacity-60 text-sm">seguidores</span>
              </button>
              <button
                onClick={handleOpenFollowing}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Users className="w-4 h-4 text-memeflow-yellow" />
                <span className="font-bold text-foreground">{followingCount}</span>
                <span className="opacity-60 text-sm">seguindo</span>
              </button>
            </div>

            {profile.favorite_humor_style && (
              <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-gradient-to-r from-memeflow-purple/20 to-memeflow-pink/20 text-memeflow-pink border border-memeflow-purple/30">
                {profile.favorite_humor_style}
              </span>
            )}

            <div className="mt-4 flex gap-2">
              {isOwnProfile ? (
                <Button onClick={() => setEditOpen(true)} variant="outline" className="gap-2">
                  <Edit className="w-4 h-4" /> Editar Perfil
                </Button>
              ) : (
                <>
                  <Button
                    onClick={handleFollow}
                    variant={isFollowing ? "outline" : "default"}
                  >
                    {isFollowing ? "Deixar de seguir" : "Seguir"}
                  </Button>
                  <Button
                    onClick={() => onStartChat?.(targetUserId!)}
                    variant="outline"
                    className="gap-2"
                  >
                    <MessageSquare className="w-4 h-4" /> Iniciar Conversa
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-foreground">Posts</h2>
        {isOwnProfile && (
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => setStatusFilter("all")}
              className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                statusFilter === "all"
                  ? "bg-memeflow-purple text-white"
                  : "bg-white/5 text-foreground hover:bg-white/10"
              }`}
            >
              Todos
            </button>
            <button
              onClick={() => setStatusFilter("public")}
              className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                statusFilter === "public"
                  ? "bg-memeflow-purple text-white"
                  : "bg-white/5 text-foreground hover:bg-white/10"
              }`}
            >
              Público
            </button>
            <button
              onClick={() => setStatusFilter("private")}
              className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                statusFilter === "private"
                  ? "bg-memeflow-purple text-white"
                  : "bg-white/5 text-foreground hover:bg-white/10"
              }`}
            >
              Privado
            </button>
            <button
              onClick={() => setStatusFilter("draft")}
              className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                statusFilter === "draft"
                  ? "bg-memeflow-purple text-white"
                  : "bg-white/5 text-foreground hover:bg-white/10"
              }`}
            >
              Rascunho
            </button>
          </div>
        )}
      </div>
      {filteredPosts.length === 0 ? (
        <p className="opacity-60 text-center py-8">
          {statusFilter === "all" ? "Nenhum post ainda" : `Nenhum post ${statusFilter === "public" ? "público" : statusFilter === "private" ? "privado" : "em rascunho"}`}
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPosts.map((post) => (
            <div
              key={post.id}
              className="group relative aspect-[9/16] rounded-2xl overflow-hidden bg-card border border-border cursor-pointer"
              onClick={() => onOpenComments(post.id)}
            >
              {post.thumbnail_url ? (
                <img
                  src={post.thumbnail_url}
                  alt={post.title}
                  className="w-full h-full object-cover"
                />
              ) : isYouTubeUrl(post.video_url) ? (
                <div className="w-full h-full bg-black flex items-center justify-center">
                  <iframe
                    width="100%"
                    height="100%"
                    src={`https://www.youtube.com/embed/${getYouTubeVideoId(post.video_url)}?controls=0&autoplay=0`}
                    title={post.title}
                    allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    loading="lazy"
                    className="w-full h-full"
                  />
                </div>
              ) : (
                <video
                  src={post.video_url}
                  crossOrigin="anonymous"
                  preload="none"
                  className="w-full h-full object-cover bg-black"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="absolute bottom-0 left-0 right-0 p-4 translate-y-full group-hover:translate-y-0 transition-transform">
                <h3 className="font-bold text-foreground text-sm truncate">{post.title}</h3>
                <p className="text-xs opacity-70">{post.category}</p>
                <p className="text-xs opacity-50 mt-1">
                  {post.status === "public" && "🌐 Público"}
                  {post.status === "private" && "🔒 Privado"}
                  {post.status === "draft" && "📝 Rascunho"}
                </p>
              </div>
              {isOwnProfile && (
                <div className="absolute top-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditPost(post);
                    }}
                    className="p-2 rounded-full bg-memeflow-purple text-white hover:bg-memeflow-pink transition-colors"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeletePostId(post.id);
                    }}
                    className="p-2 rounded-full bg-red-500 text-white hover:bg-red-600 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Edit Profile Dialog */}
      <EditProfileDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        profile={profile}
        onUpdate={fetchProfile}
      />

      {/* Edit Post Dialog */}
      {editPost && (
        <Dialog open={!!editPost} onOpenChange={() => setEditPost(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Editar Post</DialogTitle>
              <DialogDescription>Atualize as informações do post.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleUpdatePost} className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Título</Label>
                <Input
                  value={editPost.title}
                  onChange={(e) => setEditPost({ ...editPost, title: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Descrição</Label>
                <Textarea
                  value={editPost.description || ""}
                  onChange={(e) => setEditPost({ ...editPost, description: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Categoria</Label>
                  <Select
                    value={editPost.category || "Meme"}
                    onChange={(e) => setEditPost({ ...editPost, category: e.target.value })}
                    options={[
                      { value: "Meme", label: "Meme" },
                      { value: "Reação", label: "Reação" },
                      { value: "Humor", label: "Humor" },
                      { value: "Sátira", label: "Sátira" },
                    ]}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select
                    value={editPost.status}
                    onChange={(e) =>
                      setEditPost({ ...editPost, status: e.target.value as any })
                    }
                    options={[
                      { value: "public", label: "Público" },
                      { value: "private", label: "Privado" },
                      { value: "draft", label: "Rascunho" },
                    ]}
                  />
                </div>
              </div>
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setEditPost(null)}
                >
                  Cancelar
                </Button>
                <Button type="submit" className="flex-1">
                  Salvar
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Delete Confirmation */}
      {deletePostId && (
        <Dialog open={!!deletePostId} onOpenChange={() => setDeletePostId(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Excluir post?</DialogTitle>
              <DialogDescription>
                Tem certeza que deseja excluir este post? Esta ação não pode ser desfeita.
              </DialogDescription>
            </DialogHeader>
            <div className="flex gap-3 mt-4">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setDeletePostId(null)}
              >
                Cancelar
              </Button>
              <Button
                variant="destructive"
                className="flex-1"
                onClick={handleDeletePost}
              >
                Excluir
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Followers List Dialog */}
      <Dialog open={showFollowers} onOpenChange={setShowFollowers}>
        <DialogContent className="max-h-[60vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Seguidores</DialogTitle>
            <DialogDescription>
              {followers.length} pessoa{followers.length !== 1 ? "s" : ""} seguindo
            </DialogDescription>
          </DialogHeader>
          {loadingList ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-memeflow-purple" />
            </div>
          ) : followers.length === 0 ? (
            <p className="text-center py-8 opacity-60">Nenhum seguidor ainda</p>
          ) : (
            <div className="space-y-3">
              {followers.map((follower) => (
                <div
                  key={follower.id}
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/5 cursor-pointer transition-colors"
                >
                  <Avatar className="w-10 h-10">
                    <AvatarImage src={follower.avatar_url || undefined} />
                    <AvatarFallback className="text-xs">
                      {follower.username.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-foreground truncate">
                      @{follower.username}
                    </p>
                    <p className="text-xs opacity-60 truncate">{follower.full_name}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Following List Dialog */}
      <Dialog open={showFollowing} onOpenChange={setShowFollowing}>
        <DialogContent className="max-h-[60vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Seguindo</DialogTitle>
            <DialogDescription>
              {following.length} pessoa{following.length !== 1 ? "s" : ""} sendo seguida
            </DialogDescription>
          </DialogHeader>
          {loadingList ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-memeflow-purple" />
            </div>
          ) : following.length === 0 ? (
            <p className="text-center py-8 opacity-60">Não está seguindo ninguém ainda</p>
          ) : (
            <div className="space-y-3">
              {following.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/5 cursor-pointer transition-colors"
                >
                  <Avatar className="w-10 h-10">
                    <AvatarImage src={user.avatar_url || undefined} />
                    <AvatarFallback className="text-xs">
                      {user.username.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-foreground truncate">@{user.username}</p>
                    <p className="text-xs opacity-60 truncate">{user.full_name}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EditProfileDialog({
  open,
  onOpenChange,
  profile,
  onUpdate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: ProfileType;
  onUpdate: () => void;
}) {
  const { updateProfile } = useAuth();
  const [fullName, setFullName] = useState(profile.full_name || "");
  const [bio, setBio] = useState(profile.bio || "");
  const [humorStyle, setHumorStyle] = useState(profile.favorite_humor_style || "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFullName(profile.full_name || "");
    setBio(profile.bio || "");
    setHumorStyle(profile.favorite_humor_style || "");
  }, [profile, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const result = await updateProfile({
      full_name: fullName,
      bio,
      favorite_humor_style: humorStyle,
    });
    setSaving(false);
    if (result.success) {
      onOpenChange(false);
      onUpdate();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar Perfil</DialogTitle>
          <DialogDescription>Atualize suas informações pessoais.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label>Nome completo</Label>
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Bio</Label>
            <Textarea value={bio} onChange={(e) => setBio(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Estilo de humor favorito</Label>
            <Select
              value={humorStyle}
              onChange={(e) => setHumorStyle(e.target.value)}
              options={[{ value: "", label: "Selecione..." }, ...humorStyles]}
            />
          </div>
          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit" className="flex-1" disabled={saving}>
              {saving && <Loader2 className="w-4 h-4 animate-spin" />} Salvar
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
