import { createContext, useContext, useEffect, useState, type PropsWithChildren } from "react";
import { request } from "./api";
import type { RegistrationForm, User } from "./types";

interface AuthContextValue {
  user: User | null;
  setUser: (user: User | null) => void;
  loading: boolean;
  signIn: (credentials: RegistrationForm, endpoint?: string) => Promise<void>;
  signOut: () => void;
}

interface AuthResponse {
  token: string;
  user: User;
}

interface CurrentUserResponse {
  user: User;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider.");
  return context;
}

export function useAuthenticatedUser(): AuthContextValue & { user: User } {
  const context = useAuth();
  if (!context.user) throw new Error("An authenticated user is required.");
  return { ...context, user: context.user };
}

export default function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("campushub-token");
    if (!token) {
      setLoading(false);
      return;
    }
    request<CurrentUserResponse>("/auth/me")
      .then(({ user: currentUser }) => setUser(currentUser))
      .catch(() => localStorage.removeItem("campushub-token"))
      .finally(() => setLoading(false));
  }, []);

  const signIn = async (credentials: RegistrationForm, endpoint = "/auth/login") => {
    const result = await request<AuthResponse>(endpoint, {
      method: "POST",
      body: JSON.stringify(credentials)
    });
    localStorage.setItem("campushub-token", result.token);
    setUser(result.user);
  };

  const signOut = () => {
    localStorage.removeItem("campushub-token");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
