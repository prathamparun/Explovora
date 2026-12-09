import {
    createContext,
    useContext,
    useEffect,
    useState,
    type ReactNode,
  } from "react";
  import { apiRequest, type User, type AuthResponse } from "../api/api";
  
  interface AuthContextType {
    user: User | null;
    loading: boolean;
    login: (email: string, password: string) => Promise<void>;
    register: (email: string, password: string) => Promise<void>;
    logout: () => void;
    updateUser: (user: User) => void;
  }
  
  const AuthContext = createContext<AuthContextType | undefined>(undefined);
  
  export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
  
    useEffect(() => {
      async function loadUser() {
        const token = localStorage.getItem("token");
  
        if (!token) {
          setLoading(false);
          return;
        }
  
        try {
          const response = await apiRequest<{
            success: boolean;
            data: { user: User };
          }>("/auth/me", {}, true);
  
          setUser(response.data.user);
        } catch {
          localStorage.removeItem("token");
          setUser(null);
        } finally {
          setLoading(false);
        }
      }
  
      loadUser();
    }, []);
  
    async function login(email: string, password: string) {
      const response = await apiRequest<AuthResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
  
      localStorage.setItem("token", response.data.token);
      setUser(response.data.user);
    }
  
    async function register(email: string, password: string) {
      const response = await apiRequest<AuthResponse>("/auth/register", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
  
      localStorage.setItem("token", response.data.token);
      setUser(response.data.user);
    }
  
    function logout() {
      localStorage.removeItem("token");
      setUser(null);
    }
    function updateUser(updatedUser: User) {
      setUser(updatedUser);
    }
  
    return (
      <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        updateUser,
      }}
      >
        {children}
      </AuthContext.Provider>
    );
  }
  
  export function useAuth() {
    const context = useContext(AuthContext);
  
    if (!context) {
      throw new Error("useAuth must be used inside AuthProvider");
    }
  
    return context;
  }