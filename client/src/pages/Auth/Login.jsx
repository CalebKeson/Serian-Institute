// src/pages/Auth/Login.jsx

import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router";
import { useAuthStore } from "../../stores/authStore";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  Sparkles,
} from "lucide-react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

const Login = () => {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isFormValid, setIsFormValid] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const { login } = useAuthStore();
  const navigate = useNavigate();

  const currentYear = new Date().getFullYear();

  const IMAGE_URL =
    "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?ixlib=rb-4.0.3&auto=format&fit=crop&w=2070&q=80";

  const LOGO_URL = "/images/logo.png";

  /* =========================================================
     FORM VALIDATION
  ========================================================= */

  useEffect(() => {
    const { email, password } = formData;

    setIsFormValid(
      Boolean(email && password && password.length >= 6)
    );
  }, [formData]);

  /* =========================================================
     REMEMBERED EMAIL / REDIRECT
  ========================================================= */

  useEffect(() => {
    const savedEmail = localStorage.getItem("rememberedEmail");

    if (savedEmail) {
      setFormData((prev) => ({
        ...prev,
        email: savedEmail,
      }));

      setRememberMe(true);
    }

    if (localStorage.getItem("token")) {
      navigate("/dashboard");
    }
  }, [navigate]);

  /* =========================================================
     HANDLERS
  ========================================================= */

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const togglePasswordVisibility = () => {
    setShowPassword((prev) => !prev);
  };

  const handleLogoError = () => {
    setLogoError(true);
  };

  /* =========================================================
     NORMAL LOGIN
  ========================================================= */

  const onFinish = async (e) => {
    e.preventDefault();

    if (!isFormValid || isSubmitting) {
      toast.error("Please fill in all fields correctly");
      return;
    }

    if (rememberMe) {
      localStorage.setItem(
        "rememberedEmail",
        formData.email
      );
    } else {
      localStorage.removeItem("rememberedEmail");
    }

    setIsSubmitting(true);

    try {
      const result = await login(
        formData.email,
        formData.password
      );

      if (result.success) {
        toast.success("Welcome back! Login successful.");
        navigate("/dashboard");
      } else {
        toast.error(
          result.message || "Login failed. Please try again."
        );
      }
    } catch (error) {
      toast.error(
        "An unexpected error occurred. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  /* =========================================================
     ANIMATIONS
  ========================================================= */

  const containerVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.4,
        when: "beforeChildren",
        staggerChildren: 0.04,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 5 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.28, ease: "easeOut" },
    },
  };

  const imageVariants = {
    hidden: { opacity: 0, x: -12 },
    visible: {
      opacity: 1,
      x: 0,
      transition: { duration: 0.45, ease: "easeOut" },
    },
  };

  const formVariants = {
    hidden: { opacity: 0, x: 12 },
    visible: {
      opacity: 1,
      x: 0,
      transition: {
        duration: 0.45,
        ease: "easeOut",
        delay: 0.04,
      },
    },
  };

  return (
    <div
      className="
        min-h-[100dvh]
        w-full
        bg-gradient-to-br
        from-slate-50
        via-gray-50
        to-zinc-100
        flex
        items-start
        justify-center
        px-3
        sm:px-4
        pt-[7.25rem]
        md:pt-[8.25rem]
        pb-4
        md:pb-6
      "
    >
      {/* =====================================================
          MAIN LOGIN CARD
      ====================================================== */}

      <motion.div
        initial="hidden"
        animate="visible"
        variants={containerVariants}
        className="
          w-full
          max-w-3xl
          bg-white
          rounded-2xl
          shadow-xl
          shadow-slate-300/40
          overflow-hidden
          flex
          flex-col
          md:flex-row
          border
          border-white/60
          max-h-[calc(100dvh-8.25rem)]
          md:max-h-[calc(100dvh-9.5rem)]
        "
      >
        {/* ===================================================
            LEFT IMAGE PANEL (desktop only)
        ==================================================== */}

        <motion.div
          variants={imageVariants}
          className="
            hidden
            md:flex
            md:w-1/2
            relative
            overflow-hidden
            min-h-0
            self-stretch
          "
        >
          <img
            src={IMAGE_URL}
            alt="Serian Business and Technology College Campus"
            className="
              absolute
              inset-0
              w-full
              h-full
              object-cover
              transition-transform
              duration-700
              hover:scale-105
            "
          />

          <div
            className="
              absolute
              inset-0
              bg-gradient-to-t
              from-black/80
              via-black/30
              to-black/10
            "
          />

          {/* Top brand tag */}
          <div className="absolute top-4 left-4 z-10 flex items-center gap-1.5">
            <div
              className="
                w-7 h-7
                bg-white/15
                backdrop-blur-md
                rounded-md
                flex items-center justify-center
                border border-white/20
              "
            >
              <span className="text-white font-bold text-xs">
                S
              </span>
            </div>
            <span className="text-white text-[11px] font-semibold tracking-wide">
              SBTC
            </span>
          </div>

          {/* Inspirational Quote */}
          <div
            className="
              absolute
              left-5
              right-5
              bottom-5
              z-10
              text-white
            "
          >
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35, duration: 0.4 }}
            >
              <Sparkles className="w-4 h-4 mb-2 text-amber-300" />

              <p className="text-sm lg:text-[0.9375rem] font-semibold leading-snug max-w-[17.5rem]">
                "Education is the most powerful weapon which
                you can use to change the world."
              </p>

              <p className="text-[11px] text-white/70 mt-2 tracking-wide">
                — Nelson Mandela
              </p>
            </motion.div>
          </div>
        </motion.div>

        {/* ===================================================
            RIGHT LOGIN PANEL
        ==================================================== */}

        <motion.div
          variants={formVariants}
          className="
            w-full
            md:w-1/2
            flex
            flex-col
            justify-start
            overflow-y-auto
            px-5
            py-5
            sm:px-7
            sm:py-6
            md:px-7
            md:py-6
            lg:px-9
          "
        >
          {/* =================================================
              LOGO + WELCOME HEADER
          ================================================== */}

          <motion.div
            variants={itemVariants}
            className="
              flex
              items-center
              justify-between
              gap-3
              mb-4
            "
          >
            <div className="shrink-0">
              {!logoError ? (
                <img
                  src={LOGO_URL}
                  alt="SBTC Logo"
                  className="
                    h-9
                    sm:h-10
                    w-auto
                    object-contain
                  "
                  onError={handleLogoError}
                />
              ) : (
                <div
                  className="
                    w-10 h-10
                    bg-gradient-to-br
                    from-indigo-500
                    to-sky-500
                    rounded-lg
                    flex items-center justify-center
                    shadow-sm
                    shadow-indigo-200
                  "
                >
                  <span className="text-white font-bold text-base">
                    S
                  </span>
                </div>
              )}
            </div>

            <div className="text-right min-w-0">
              <h1
                className="
                  text-base
                  sm:text-lg
                  font-bold
                  text-slate-800
                  leading-tight
                  tracking-tight
                "
              >
                Welcome back
              </h1>

              <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5">
                Sign in to continue
              </p>
            </div>
          </motion.div>

          {/* =================================================
              LOGIN FORM
          ================================================== */}

          <motion.form
            variants={itemVariants}
            onSubmit={onFinish}
            className="space-y-2.5"
          >
            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="
                  block
                  text-[10px]
                  sm:text-[11px]
                  font-semibold
                  text-slate-700
                  mb-1
                "
              >
                Email address
              </label>

              <div className="relative">
                <Mail
                  className="
                    absolute
                    left-2.5
                    top-1/2
                    -translate-y-1/2
                    w-3.5 h-3.5
                    text-slate-400
                    pointer-events-none
                  "
                />

                <input
                  id="email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                  className="
                    w-full
                    h-9
                    pl-8
                    pr-3
                    text-xs
                    text-slate-800
                    bg-slate-50
                    border
                    border-slate-200
                    rounded-lg
                    outline-none
                    placeholder:text-slate-400
                    placeholder:text-[11px]
                    focus:bg-white
                    focus:ring-2
                    focus:ring-indigo-400/25
                    focus:border-indigo-400
                    transition-all
                    duration-150
                  "
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="
                  block
                  text-[10px]
                  sm:text-[11px]
                  font-semibold
                  text-slate-700
                  mb-1
                "
              >
                Password
              </label>

              <div className="relative">
                <Lock
                  className="
                    absolute
                    left-2.5
                    top-1/2
                    -translate-y-1/2
                    w-3.5 h-3.5
                    text-slate-400
                    pointer-events-none
                  "
                />

                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  minLength={6}
                  required
                  className="
                    w-full
                    h-9
                    pl-8
                    pr-9
                    text-xs
                    text-slate-800
                    bg-slate-50
                    border
                    border-slate-200
                    rounded-lg
                    outline-none
                    placeholder:text-slate-400
                    placeholder:text-[11px]
                    focus:bg-white
                    focus:ring-2
                    focus:ring-indigo-400/25
                    focus:border-indigo-400
                    transition-all
                    duration-150
                  "
                />

                <button
                  type="button"
                  onClick={togglePasswordVisibility}
                  aria-label={
                    showPassword
                      ? "Hide password"
                      : "Show password"
                  }
                  className="
                    absolute
                    right-2.5
                    top-1/2
                    -translate-y-1/2
                    text-slate-400
                    hover:text-indigo-500
                    transition-colors
                  "
                >
                  {showPassword ? (
                    <EyeOff className="w-3.5 h-3.5" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Remember / Forgot */}
            <div className="flex items-center justify-between gap-3 pt-0.5">
              <label className="flex items-center gap-1.5 cursor-pointer min-w-0">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) =>
                    setRememberMe(e.target.checked)
                  }
                  className="
                    w-3 h-3
                    shrink-0
                    rounded
                    border-slate-300
                    text-indigo-600
                    focus:ring-indigo-500
                    cursor-pointer
                  "
                />

                <span className="text-[10px] sm:text-[11px] text-slate-600 whitespace-nowrap">
                  Remember me
                </span>
              </label>

              <Link
                to="/forgot-password"
                className="
                  text-[10px]
                  sm:text-[11px]
                  font-semibold
                  text-indigo-600
                  hover:text-indigo-700
                  hover:underline
                  whitespace-nowrap
                "
              >
                Forgot password?
              </Link>
            </div>

            {/* Sign In */}
            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.985 }}
              type="submit"
              disabled={
                !isFormValid ||
                isSubmitting
              }
              className="
                w-full
                h-9
                flex
                items-center
                justify-center
                gap-1.5
                rounded-lg
                bg-gradient-to-r
                from-indigo-600
                to-sky-600
                hover:from-indigo-700
                hover:to-sky-700
                text-white
                text-xs
                font-semibold
                shadow-md
                shadow-indigo-200
                hover:shadow-lg
                hover:shadow-indigo-300
                transition-all
                duration-200
                disabled:opacity-50
                disabled:cursor-not-allowed
                disabled:shadow-none
              "
            >
              {isSubmitting ? (
                <div
                  className="
                    w-3.5 h-3.5
                    border-2
                    border-white
                    border-t-transparent
                    rounded-full
                    animate-spin
                  "
                />
              ) : (
                <>
                  <LogIn className="w-3.5 h-3.5" />
                  Sign in
                </>
              )}
            </motion.button>
          </motion.form>

          {/* =================================================
              FOOTER
          ================================================== */}

          <motion.p
            variants={itemVariants}
            className="
              text-center
              text-[9px]
              text-slate-400
              mt-3
            "
          >
            © {currentYear} Serian Business and Technology College.
            All rights reserved.
          </motion.p>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default Login;