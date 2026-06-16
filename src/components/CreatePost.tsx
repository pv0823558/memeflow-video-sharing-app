import { useState, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Loader2, Upload, Video, Link } from "lucide-react";
import { toast } from "sonner";

interface CreatePostProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPostCreated: () => void;
}

const categories = [
  { value: "Meme", label: "Meme" },
  { value: "Reação", label: "Reação" },
  { value: "Humor", label: "Humor" },
  { value: "Sátira", label: "Sátira" },
];

const statuses = [
  { value: "public", label: "Público" },
  { value: "private", label: "Privado" },
  { value: "draft", label: "Rascunho" },
];

export function CreatePost({ open, onOpenChange, onPostCreated }: CreatePostProps) {
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Meme");
  const [status, setStatus] = useState("public");
  const [videoUrl, setVideoUrl] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [uploadMode, setUploadMode] = useState<"url" | "file">("url");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setCategory("Meme");
    setStatus("public");
    setVideoUrl("");
    setThumbnailUrl("");
    setVideoFile(null);
    setThumbnailFile(null);
    setUploadMode("url");
  };

  const uploadFile = async (file: File, bucket: string, path: string) => {
    const { error, data } = await supabase.storage.from(bucket).upload(path, file, {
      cacheControl: "3600",
      upsert: true,
    });
    if (error) throw error;
    const { data: publicUrl } = supabase.storage.from(bucket).getPublicUrl(data.path);
    return publicUrl.publicUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error("Faça login para publicar");
      return;
    }

    // Validar URL do vídeo
    if (uploadMode === "url" && videoUrl) {
      try {
        new URL(videoUrl);
      } catch {
        toast.error("URL inválida");
        return;
      }
    }

    setLoading(true);
    try {
      let finalVideoUrl = videoUrl;
      let finalThumbnailUrl = thumbnailUrl;

      if (uploadMode === "file" && videoFile) {
        const videoPath = `public/videos/${user.id}/${crypto.randomUUID()}.mp4`;
        finalVideoUrl = await uploadFile(videoFile, "videos", videoPath);
      }

      if (thumbnailFile) {
        const thumbPath = `public/thumbnails/${user.id}/${crypto.randomUUID()}.jpg`;
        finalThumbnailUrl = await uploadFile(thumbnailFile, "thumbnails", thumbPath);
      }

      if (!finalVideoUrl) {
        throw new Error("Adicione um vídeo");
      }

      const { error } = await supabase.from("posts").insert({
        user_id: user.id,
        title,
        description,
        category,
        video_url: finalVideoUrl,
        thumbnail_url: finalThumbnailUrl || null,
        status,
      });

      if (error) throw error;

      toast.success("Post publicado com sucesso!");
      resetForm();
      onOpenChange(false);
      onPostCreated();
    } catch (error: any) {
      toast.error(error.message || "Erro ao publicar post");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Video className="w-5 h-5 text-memeflow-pink" />
            Novo Post
          </DialogTitle>
          <DialogDescription>
            Compartilhe seu meme com a comunidade MemeFlow.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="title">Título</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Dê um título engraçado"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Conte mais sobre o vídeo"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="category">Categoria</Label>
              <Select
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                options={categories}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select
                id="status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                options={statuses}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Vídeo</Label>
            <div className="flex gap-2 mb-2">
              <button
                type="button"
                onClick={() => setUploadMode("url")}
                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all ${
                  uploadMode === "url"
                    ? "bg-memeflow-purple text-white"
                    : "bg-muted opacity-70"
                }`}
              >
                <Link className="w-4 h-4" /> URL
              </button>
              <button
                type="button"
                onClick={() => setUploadMode("file")}
                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all ${
                  uploadMode === "file"
                    ? "bg-memeflow-purple text-white"
                    : "bg-muted opacity-70"
                }`}
              >
                <Upload className="w-4 h-4" /> Arquivo
              </button>
            </div>

            {uploadMode === "url" ? (
              <div className="space-y-3">
                <Input
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://exemplo.com/video.mp4"
                  required
                />
                <div className="bg-memeflow-yellow/10 border border-memeflow-yellow/30 rounded-lg p-3 text-sm text-foreground">
                  <p className="font-semibold mb-1">ℹ️ Dicas de URL de Vídeo:</p>
                  <ul className="text-xs opacity-80 space-y-1">
                    <li>✅ Links do YouTube: youtube.com/watch?v=..., youtu.be/..., shorts/...</li>
                    <li>✅ URLs diretas: arquivo.mp4, arquivo.webm, etc</li>
                    <li>✅ Recomendado: Upload direto de arquivo (mais rápido)</li>
                  </ul>
                </div>
              </div>
            ) : (
              <div
                onClick={() => videoInputRef.current?.click()}
                className="border-2 border-dashed border-memeflow-purple/30 rounded-xl p-6 text-center cursor-pointer hover:border-memeflow-purple transition-colors"
              >
                <Upload className="w-8 h-8 mx-auto text-memeflow-purple mb-2" />
                <p className="text-sm opacity-70">
                  {videoFile ? videoFile.name : "Clique para selecionar um vídeo"}
                </p>
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="thumbnail">Thumbnail (opcional)</Label>
            <div
              onClick={() => thumbInputRef.current?.click()}
              className="border-2 border-dashed border-memeflow-pink/30 rounded-xl p-4 text-center cursor-pointer hover:border-memeflow-pink transition-colors"
            >
              <Upload className="w-6 h-6 mx-auto text-memeflow-pink mb-2" />
              <p className="text-sm opacity-70">
                {thumbnailFile ? thumbnailFile.name : "Clique para fazer upload da thumbnail"}
              </p>
              <input
                ref={thumbInputRef}
                id="thumbnail"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)}
              />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button type="submit" className="flex-1" disabled={loading}>
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Publicar
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
