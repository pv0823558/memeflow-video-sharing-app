import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import { Toaster, toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { ThemeProvider } from "@/hooks/useTheme";
import { Auth } from "@/components/Auth";
import { ResetPassword } from "@/components/ResetPassword";
import { Layout } from "@/components/Layout";
import { Feed } from "@/components/Feed";
import { CreatePost } from "@/components/CreatePost";
import { Profile } from "@/components/Profile";
import { Comments } from "@/components/Comments";
import { Chat } from "@/components/Chat";
import { Button } from "@/components/ui/button";
import { Loader2, Plus } from "lucide-react";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  const [showedToast, setShowedToast] = useState(false);

  useEffect(() => {
    if (!loading && !user && !showedToast) {
      toast.info("Faça login para acessar esta página");
      setShowedToast(true);
    }
  }, [loading, user, showedToast]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-memeflow-black">
        <Loader2 className="w-10 h-10 animate-spin text-memeflow-purple" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  const from = (location.state as any)?.from?.pathname || "/";

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-memeflow-black">
        <Loader2 className="w-10 h-10 animate-spin text-memeflow-purple" />
      </div>
    );
  }

  if (user) {
    return <Navigate to={from} replace />;
  }

  return <>{children}</>;
}

function AppContent() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [currentView, setCurrentView] = useState("feed");
  const [createPostOpen, setCreatePostOpen] = useState(false);
  const [commentsPostId, setCommentsPostId] = useState<string | null>(null);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [profileUserId, setProfileUserId] = useState<string | null>(null);
  const [chatUserId, setChatUserId] = useState<string | null>(null);

  useEffect(() => {
    const path = location.pathname;
    if (path === "/") setCurrentView("feed");
    else if (path === "/chat") setCurrentView("chat");
    else if (path.startsWith("/profile")) setCurrentView("profile");
    else if (path === "/create") setCurrentView("create");
  }, [location]);

  const handleNavigate = (view: string) => {
    setCurrentView(view);
    setProfileUserId(null);
    setChatUserId(null);
    switch (view) {
      case "feed":
        navigate("/");
        break;
      case "chat":
        navigate("/chat");
        break;
      case "profile":
        navigate("/profile");
        break;
      case "create":
        setCreatePostOpen(true);
        break;
    }
  };

  const handleOpenComments = (postId: string) => {
    setCommentsPostId(postId);
    setCommentsOpen(true);
  };

  const handleOpenProfile = (userId: string) => {
    setProfileUserId(userId);
    navigate(`/profile/${userId}`);
  };

  const handleStartChat = (userId: string) => {
    setChatUserId(userId);
    setCurrentView("chat");
    navigate("/chat");
  };

  const handlePostCreated = () => {
    setCreatePostOpen(false);
    if (currentView !== "feed") {
      navigate("/");
      setCurrentView("feed");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-memeflow-black">
        <Loader2 className="w-10 h-10 animate-spin text-memeflow-purple" />
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <Auth />
        <Toaster richColors position="top-center" />
      </>
    );
  }

  return (
    <>
      <Layout
        currentView={currentView}
        onNavigate={handleNavigate}
        onCreatePost={() => setCreatePostOpen(true)}
      >
        <Routes>
          <Route
            path="/"
            element={
              <Feed
                onOpenComments={handleOpenComments}
                onOpenProfile={handleOpenProfile}
              />
            }
          />
          <Route
            path="/chat"
            element={<Chat initialUserId={chatUserId} />}
          />
          <Route
            path="/profile"
            element={
              <Profile
                onOpenComments={handleOpenComments}
                onPostCreated={handlePostCreated}
                onStartChat={handleStartChat}
              />
            }
          />
          <Route
            path="/profile/:userId"
            element={
              <Profile
                userId={profileUserId || undefined}
                onOpenComments={handleOpenComments}
                onPostCreated={handlePostCreated}
                onStartChat={handleStartChat}
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>

      <CreatePost
        open={createPostOpen}
        onOpenChange={setCreatePostOpen}
        onPostCreated={handlePostCreated}
      />

      <Comments
        postId={commentsPostId}
        open={commentsOpen}
        onOpenChange={setCommentsOpen}
      />

      {/* Floating action button for mobile create post */}
      <Button
        onClick={() => setCreatePostOpen(true)}
        className="fixed bottom-24 right-4 md:hidden w-14 h-14 rounded-full shadow-2xl z-50 p-0"
      >
        <Plus className="w-6 h-6" />
      </Button>

      <Toaster richColors position="top-center" />
    </>
  );
}

function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/login"
            element={
              <PublicRoute>
                <Auth />
              </PublicRoute>
            }
          />
          <Route
            path="/reset-password"
            element={
              <PublicRoute>
                <ResetPassword />
              </PublicRoute>
            }
          />
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <AppContent />
              </ProtectedRoute>
            }
          />
        </Routes>
        <Toaster richColors position="top-center" />
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
