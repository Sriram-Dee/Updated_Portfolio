import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { motion } from "framer-motion";
import { Lock, Eye, EyeOff, ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";

import { Button, Input } from "@/components/ui";
import { GradientText, SpotlightCard } from "@/components/effects";

function getRetryAfterHeader(headers) {
  if (!headers) return null;
  if (typeof headers.get === "function") {
    return headers.get("retry-after") || headers.get("Retry-After");
  }
  return headers["retry-after"] ?? headers["Retry-After"] ?? null;
}

function formatLoginError(err) {
  const status = err?.response?.status;
  const serverMessage = err?.response?.data?.error;

  if (status === 429) {
    const retryAfterRaw = getRetryAfterHeader(err?.response?.headers);
    const seconds = Number(retryAfterRaw);
    if (Number.isFinite(seconds) && seconds > 0) {
      const minutes = Math.ceil(seconds / 60);
      return `Too many failed login attempts. Try again in ${seconds} seconds (~${minutes} min).`;
    }
    return (
      serverMessage ||
      "Too many failed login attempts. Please wait before trying again."
    );
  }

  return serverMessage || "Login failed";
}

const Login = () => {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!password.trim()) {
      setError("Password is required");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await axios.post(
        "/api/login",
        { password },
        { withCredentials: true },
      );

      toast.success("Login successful!");
      navigate("/admin");
    } catch (err) {
      const message = formatLoginError(err);
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 relative bg-main text-text-primary">
      <div className="absolute inset-0 mesh-gradient opacity-50" />
      <div className="absolute inset-0 bg-noise" />

      <motion.a
        href="/"
        className="absolute top-8 left-8 flex items-center gap-2 text-text-secondary hover:text-text-primary transition"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
      >
        <ArrowLeft size={20} />
        <span>Back to Portfolio</span>
      </motion.a>

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md relative"
      >
        <SpotlightCard className="glass p-8">
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-accent to-accent-secondary flex items-center justify-center mx-auto mb-6 shadow-lg shadow-accent/25">
              <Lock size={28} className="text-on-accent" />
            </div>
            <h1 className="text-2xl font-bold font-heading mb-2">
              <GradientText>Admin Access</GradientText>
            </h1>
            <p className="text-text-secondary">
              Enter your password to continue
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  aria-label="Password"
                  aria-invalid={Boolean(error)}
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                  icon={<Lock size={18} />}
                  className="pr-12"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary transition"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {error && (
                <p
                  role="alert"
                  className="text-sm text-error flex items-center gap-1.5"
                >
                  {error}
                </p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full"
              size="lg"
              loading={loading}
            >
              Sign In
            </Button>
          </form>

          <p className="text-center text-text-muted text-xs mt-6">
            This is a secured admin area. Unauthorized access is prohibited.
          </p>
        </SpotlightCard>

        <div className="absolute -z-10 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-accent/20 rounded-full blur-3xl" />
      </motion.div>
    </div>
  );
};

export default Login;
