import { useEffect, useState, useCallback, useRef } from "react";
import { supabase, type Chat as ChatType, type Message, type Profile } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Loader2, Send, ChevronLeft, MessageSquarePlus, MoreVertical, Trash2, Edit2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ChatProps {
  initialChatId?: string | null;
  initialUserId?: string | null;
}

export function Chat({ initialChatId, initialUserId }: ChatProps) {
  const { user } = useAuth();
  const [chats, setChats] = useState<ChatType[]>([]);
  const [activeChat, setActiveChat] = useState<ChatType | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [profiles, setProfiles] = useState<Map<string, Profile>>(new Map());
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState<{ type: "message" | "chat"; id?: string } | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const fetchChats = useCallback(async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from("chats")
        .select("*")
        .or(`participant1_id.eq.${user.id},participant2_id.eq.${user.id}`)
        .order("last_message_time", { ascending: false });
      if (error) throw error;
      const chatsData = (data || []) as ChatType[];

      const profileIds = new Set<string>();
      chatsData.forEach((chat) => {
        const otherId = chat.participant1_id === user.id ? chat.participant2_id : chat.participant1_id;
        profileIds.add(otherId);
      });

      if (profileIds.size > 0) {
        const { data: profilesData } = await supabase
          .from("profiles")
          .select("*")
          .in("id", Array.from(profileIds));
        const profileMap = new Map<string, Profile>();
        (profilesData || []).forEach((p) => profileMap.set(p.id, p as Profile));
        setProfiles(profileMap);
      }

      const chatsWithParticipants = chatsData.map((chat) => {
        const otherId = chat.participant1_id === user.id ? chat.participant2_id : chat.participant1_id;
        return { ...chat, participant: profiles.get(otherId) };
      });

      setChats(chatsWithParticipants);
    } catch (error: any) {
      toast.error(error.message || "Erro ao carregar chats");
    }
  }, [user, profiles]);

  useEffect(() => {
    fetchChats();
  }, [fetchChats]);

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel("chats")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "chats" },
        () => fetchChats()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchChats]);

  const fetchMessages = useCallback(async (chatId: string) => {
    try {
      const { data, error } = await supabase
        .from("messages")
        .select("*, sender:sender_id (*)")
        .eq("chat_id", chatId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      setMessages((data || []) as Message[]);
    } catch (error: any) {
      toast.error(error.message || "Erro ao carregar mensagens");
    }
  }, []);

  const startChat = useCallback(async (otherUserId: string) => {
    if (!user) return;
    try {
      const p1 = user.id < otherUserId ? user.id : otherUserId;
      const p2 = user.id < otherUserId ? otherUserId : user.id;

      const { data: existing } = await supabase
        .from("chats")
        .select("*")
        .eq("participant1_id", p1)
        .eq("participant2_id", p2)
        .single();

      if (existing) {
        setActiveChat(existing as ChatType);
        fetchMessages(existing.id);
        return;
      }

      const { data: newChat, error } = await supabase
        .from("chats")
        .insert({ participant1_id: p1, participant2_id: p2 })
        .select()
        .single();
      if (error) throw error;
      setActiveChat(newChat as ChatType);
      setMessages([]);
      fetchChats();
    } catch (error: any) {
      if (error.code !== "PGRST116") {
        toast.error(error.message || "Erro ao iniciar conversa");
      }
    }
  }, [user, fetchMessages, fetchChats]);

  useEffect(() => {
    if (initialChatId && !activeChat) {
      const chat = chats.find((c) => c.id === initialChatId);
      if (chat) {
        setActiveChat(chat);
        fetchMessages(chat.id);
      }
    }
  }, [initialChatId, chats, activeChat, fetchMessages]);

  useEffect(() => {
    if (initialUserId && !activeChat) {
      startChat(initialUserId);
    }
  }, [initialUserId, activeChat, startChat]);

  useEffect(() => {
    if (!activeChat) return;
    setLoading(true);
    fetchMessages(activeChat.id).then(() => setLoading(false));

    const channel = supabase
      .channel(`messages:${activeChat.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `chat_id=eq.${activeChat.id}` },
        async (payload) => {
          const { data } = await supabase
            .from("messages")
            .select("*, sender:sender_id (*)")
            .eq("id", payload.new.id)
            .single();
          if (data) {
            setMessages((prev) => [...prev, data as Message]);
          }
          if (payload.new.sender_id !== user?.id) {
            await supabase.from("messages").update({ read: true }).eq("id", payload.new.id);
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "messages", filter: `chat_id=eq.${activeChat.id}` },
        (payload) => {
          setMessages((prev) => prev.filter((m) => m.id !== payload.old.id));
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeChat, fetchMessages, user?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "auto" });
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activeChat || !newMessage.trim()) return;

    const messageContent = newMessage.trim();
    const tempId = `temp-${Date.now()}`;
    
    // Optimistic update - mostrar mensagem imediatamente
    const optimisticMessage: Message = {
      id: tempId,
      chat_id: activeChat.id,
      sender_id: user.id,
      content: messageContent,
      created_at: new Date().toISOString(),
      read: true,
      sender: user as any,
    };

    setMessages((prev) => [...prev, optimisticMessage]);
    setNewMessage("");
    setSending(true);

    try {
      const { data, error } = await supabase.from("messages").insert({
        chat_id: activeChat.id,
        sender_id: user.id,
        content: messageContent,
      }).select("*, sender:sender_id (*)").single();

      if (error) throw error;

      // Substitui a mensagem otimista pela real
      if (data) {
        setMessages((prev) =>
          prev.map((m) => (m.id === tempId ? (data as Message) : m))
        );
      }

      // Atualiza o último chat com nova mensagem
      await supabase.from("chats").update({
        last_message: messageContent,
        last_message_time: new Date().toISOString(),
      }).eq("id", activeChat.id);
    } catch (error: any) {
      // Rollback: remove mensagem otimista se falhar
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      toast.error(error.message || "Erro ao enviar mensagem");
    } finally {
      setSending(false);
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    try {
      const { error } = await supabase.from("messages").delete().eq("id", messageId);
      if (error) throw error;
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
      toast.success("Mensagem deletada");
      setDeleteConfirm(null);
    } catch (error: any) {
      toast.error(error.message || "Erro ao deletar mensagem");
    }
  };

  const handleEditMessage = async (messageId: string) => {
    if (!editingContent.trim()) return;
    try {
      const { error } = await supabase
        .from("messages")
        .update({ content: editingContent.trim() })
        .eq("id", messageId);
      if (error) throw error;
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, content: editingContent.trim() } : m))
      );
      toast.success("Mensagem editada");
      setEditingMessageId(null);
      setEditingContent("");
    } catch (error: any) {
      toast.error(error.message || "Erro ao editar mensagem");
    }
  };

  const handleDeleteChat = async () => {
    if (!activeChat) return;
    try {
      const { error: messagesError } = await supabase
        .from("messages")
        .delete()
        .eq("chat_id", activeChat.id);
      if (messagesError) throw messagesError;

      const { error: chatError } = await supabase.from("chats").delete().eq("id", activeChat.id);
      if (chatError) throw chatError;

      setChats((prev) => prev.filter((c) => c.id !== activeChat.id));
      setActiveChat(null);
      toast.success("Chat deletado");
      setDeleteConfirm(null);
    } catch (error: any) {
      toast.error(error.message || "Erro ao deletar chat");
    }
  };

  const getOtherParticipant = (chat: ChatType) => {
    if (!user) return null;
    const otherId = chat.participant1_id === user.id ? chat.participant2_id : chat.participant1_id;
    return profiles.get(otherId);
  };

  const formatTime = (date: string | null) => {
    if (!date) return "";
    return new Date(date).toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (!user) return null;

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-5rem)] bg-card/30 border border-border rounded-3xl overflow-hidden">
      <div className="flex h-full">
        {/* Chat List */}
        <div className={`${activeChat ? "hidden md:flex" : "flex"} w-full md:w-80 flex-col border-r border-border`}>
          <div className="p-4 border-b border-border">
            <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
              <MessageSquarePlus className="w-5 h-5 text-memeflow-pink" /> Direct
            </h2>
          </div>
          <div className="flex-1 overflow-y-auto">
            {chats.length === 0 ? (
              <div className="p-8 text-center">
                <p className="opacity-60 text-sm">Nenhuma conversa ainda</p>
                <p className="opacity-40 text-xs mt-1">Inicie uma conversa no perfil de um usuário</p>
              </div>
            ) : (
              chats.map((chat) => {
                const participant = getOtherParticipant(chat);
                return (
                  <button
                    key={chat.id}
                    onClick={() => {
                      setActiveChat(chat);
                      fetchMessages(chat.id);
                    }}
                    className={`w-full flex items-center gap-3 p-4 hover:bg-white/5 transition-colors text-left ${
                      activeChat?.id === chat.id ? "bg-white/10" : ""
                    }`}
                  >
                    <Avatar className="w-12 h-12 shrink-0">
                      <AvatarImage src={participant?.avatar_url || undefined} />
                      <AvatarFallback className="text-sm">
                        {participant?.username?.slice(0, 2).toUpperCase() || "U"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-foreground truncate">
                        @{participant?.username || "usuário"}
                      </p>
                      <p className="text-sm opacity-60 truncate">
                        {chat.last_message || "Inicie a conversa"}
                      </p>
                    </div>
                    {chat.last_message_time && (
                      <span className="text-xs opacity-40 shrink-0">
                        {formatTime(chat.last_message_time)}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Active Chat */}
        <div className={`${activeChat ? "flex" : "hidden md:flex"} flex-1 flex-col`}>
          {activeChat ? (
            <>
              <div className="flex items-center gap-3 p-4 border-b border-border">
                <button
                  onClick={() => setActiveChat(null)}
                  className="md:hidden p-2 -ml-2 opacity-70 hover:opacity-100"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <Avatar className="w-10 h-10">
                  <AvatarImage src={getOtherParticipant(activeChat)?.avatar_url || undefined} />
                  <AvatarFallback className="text-xs">
                    {getOtherParticipant(activeChat)?.username?.slice(0, 2).toUpperCase() || "U"}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <p className="font-bold text-foreground">
                    @{getOtherParticipant(activeChat)?.username || "usuário"}
                  </p>
                  <p className="text-xs opacity-50">Online</p>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="opacity-70 hover:opacity-100">
                      <MoreVertical className="w-5 h-5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={() => setDeleteConfirm({ type: "chat" })}
                      className="text-red-400 focus:text-red-400"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Deletar Chat
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {loading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="w-8 h-8 animate-spin text-memeflow-purple" />
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMe = msg.sender_id === user.id;
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isMe ? "justify-end" : "justify-start"} group relative`}
                      >
                        <div
                          className={`max-w-xs px-4 py-2.5 rounded-2xl break-words ${
                            isMe
                              ? "bg-gradient-to-r from-memeflow-purple to-memeflow-pink text-white rounded-tr-none"
                              : "bg-muted text-white rounded-tl-none"
                          }`}
                        >
                          {editingMessageId === msg.id ? (
                            <input
                              type="text"
                              value={editingContent}
                              onChange={(e) => setEditingContent(e.target.value)}
                              className="w-full bg-white/10 text-white px-2 py-1 rounded text-sm"
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleEditMessage(msg.id);
                                if (e.key === "Escape") {
                                  setEditingMessageId(null);
                                  setEditingContent("");
                                }
                              }}
                            />
                          ) : (
                            <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                          )}
                          <span className="text-[10px] opacity-70 mt-1 block">
                            {formatTime(msg.created_at)}
                            {isMe && (
                              <span className="ml-1">{msg.read ? "✓✓" : "✓"}</span>
                            )}
                          </span>
                        </div>
                        {isMe && (
                          <div className="absolute -right-12 top-0 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            {editingMessageId === msg.id ? (
                              <>
                                <button
                                  onClick={() => handleEditMessage(msg.id)}
                                  className="p-1.5 rounded bg-memeflow-purple text-white hover:bg-memeflow-pink transition-colors text-xs font-semibold"
                                >
                                  Salvar
                                </button>
                                <button
                                  onClick={() => {
                                    setEditingMessageId(null);
                                    setEditingContent("");
                                  }}
                                  className="p-1.5 rounded bg-white/20 text-white hover:bg-white/30 transition-colors text-xs font-semibold"
                                >
                                  Cancelar
                                </button>
                              </>
                            ) : (
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <button className="p-1 rounded hover:bg-white/20 transition-colors opacity-70 hover:opacity-100">
                                    <MoreVertical className="w-4 h-4" />
                                  </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-32">
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setEditingMessageId(msg.id);
                                      setEditingContent(msg.content);
                                    }}
                                  >
                                    <Edit2 className="w-4 h-4 mr-2" />
                                    Editar
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => setDeleteConfirm({ type: "message", id: msg.id })}
                                    className="text-red-400 focus:text-red-400"
                                  >
                                    <Trash2 className="w-4 h-4 mr-2" />
                                    Deletar
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              <form onSubmit={handleSend} className="p-4 border-t border-border">
                <div className="flex gap-3">
                  <Input
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Digite uma mensagem..."
                    className="flex-1"
                  />
                  <Button
                    type="submit"
                    size="icon"
                    className="h-10 w-10 shrink-0"
                    disabled={sending || !newMessage.trim()}
                  >
                    {sending ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Send className="w-5 h-5" />
                    )}
                  </Button>
                </div>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-memeflow-purple to-memeflow-pink flex items-center justify-center mb-4">
                <Send className="w-10 h-10 text-white" />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-2">Suas mensagens</h3>
              <p className="opacity-60 text-sm max-w-xs">
                Selecione uma conversa ou visite um perfil para iniciar um chat
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {deleteConfirm?.type === "chat" ? "Deletar Chat" : "Deletar Mensagem"}
            </DialogTitle>
            <DialogDescription>
              {deleteConfirm?.type === "chat"
                ? "Tem certeza que deseja deletar este chat? Esta ação não pode ser desfeita."
                : "Tem certeza que deseja deletar esta mensagem? Esta ação não pode ser desfeita."}
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-3 justify-end mt-6">
            <Button
              variant="outline"
              onClick={() => setDeleteConfirm(null)}
            >
              Cancelar
            </Button>
            <Button
              className="bg-red-600 hover:bg-red-700"
              onClick={() => {
                if (deleteConfirm?.type === "chat") {
                  handleDeleteChat();
                } else if (deleteConfirm?.id) {
                  handleDeleteMessage(deleteConfirm.id);
                }
              }}
            >
              Deletar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
