import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { Eye, EyeOff, Loader2, Sparkles, Moon, Sun } from "lucide-react";

type AuthMode = "login" | "register" | "forgot";

export function Auth() {
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { signIn, signUp, resetPassword } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (mode === "login") {
      await signIn(email, password);
    } else if (mode === "register") {
      await signUp(email, password, username, fullName);
    } else if (mode === "forgot") {
      await resetPassword(email);
    }

    setLoading(false);
  };

  const switchMode = (newMode: AuthMode) => {
    setMode(newMode);
    setEmail("");
    setPassword("");
    setUsername("");
    setFullName("");
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <button
        onClick={toggleTheme}
        className="fixed top-4 right-4 p-2 rounded-lg border border-border bg-card/50 hover:bg-card hover:opacity-100 opacity-60 transition-all"
      >
        {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
      </button>
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-memeflow-purple via-memeflow-pink to-memeflow-yellow shadow-2xl shadow-purple-500/30 mb-4">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-memeflow-purple via-memeflow-pink to-memeflow-yellow">
            MemeFlow
          </h1>
          <p className="mt-2 opacity-60">A rede social dos memes curtos</p>
        </div>

        <div className="bg-card/80 backdrop-blur-xl border border-border rounded-3xl p-8 shadow-2xl">
          <h2 className="text-2xl font-bold mb-6 text-center">
            {mode === "login" && "Bem-vindo de volta"}
            {mode === "register" && "Criar conta"}
            {mode === "forgot" && "Recuperar senha"}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="username">Username</Label>
                  <Input
                    id="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="seu_username"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fullName">Nome completo</Label>
                  <Input
                    id="fullName"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Seu nome"
                    required
                  />
                </div>
              </>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                required
              />
            </div>

            {mode !== "forgot" && (
              <div className="space-y-2">
                <Label htmlFor="password">Senha</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            <Button
              type="submit"
              className="w-full h-12 text-base font-bold"
              disabled={loading}
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === "login" && "Entrar"}
              {mode === "register" && "Criar conta"}
              {mode === "forgot" && "Enviar link"}
            </Button>
          </form>

          <div className="mt-6 text-center space-y-2">
            {mode === "login" && (
              <>
                <button
                  onClick={() => switchMode("forgot")}
                  className="text-sm text-memeflow-purple hover:text-memeflow-pink transition-colors"
                >
                  Esqueceu a senha?
                </button>
                <p className="text-sm opacity-60">
                  Não tem conta?{" "}
                  <button
                    onClick={() => switchMode("register")}
                    className="text-memeflow-pink hover:text-memeflow-yellow font-semibold"
                  >
                    Cadastre-se
                  </button>
                </p>
              </>
            )}
            {mode === "register" && (
              <p className="text-sm opacity-60">
                Já tem conta?{" "}
                <button
                  onClick={() => switchMode("login")}
                  className="text-memeflow-pink hover:text-memeflow-yellow font-semibold"
                >
                  Faça login
                </button>
              </p>
            )}
            {mode === "forgot" && (
              <button
                onClick={() => switchMode("login")}
                className="text-sm text-memeflow-pink hover:text-memeflow-yellow font-semibold"
              >
                Voltar para o login
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
