import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { GoogleLogin } from "@react-oauth/google"

// REVISI: Menggunakan env variable dengan fallback ke localhost
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

export default function AuthPage({ onLoginSuccess, initialTab = "login", onBackToDashboard }) {
  const [activeTab, setActiveTab] = useState(initialTab) 
  const [chooseAdmin, setChooseAdmin] = useState(false)

  // State untuk Onboarding Google
  const [isOnboarding, setIsOnboarding] = useState(false) 
  const [googleUser, setGoogleUser] = useState({ name: "", email: "" }) 
  const [telegramOnboarding, setTelegramOnboarding] = useState("")
  const [fullnameOnboarding, setFullnameOnboarding] = useState("")

  // REVISI: State untuk Form Login Manual
  const [loginEmail, setLoginEmail] = useState("")
  const [loginPassword, setLoginPassword] = useState("")

  // REVISI: State untuk Form Sign Up Manual
  const [signupFullname, setSignupFullname] = useState("")
  const [signupEmail, setSignupEmail] = useState("")
  const [signupPassword, setSignupPassword] = useState("")
  const [signupTelegram, setSignupTelegram] = useState("")

  // 1. HANDLER LOGIN MANUAL
  const handleLogin = async (e) => {
    e.preventDefault()
    
    try {
      // Jika ingin menghubungkan ke API login FastAPI:
      /*
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword, is_admin: chooseAdmin })
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.detail || "Login gagal")
      onLoginSuccess(result.is_admin, result.name)
      */

      // Fallback lokal sementara:
      onLoginSuccess(chooseAdmin, chooseAdmin ? "Admin Geosense" : (loginEmail.split("@")[0] || "User Manual"))
    } catch (err) {
      console.error("Gagal Login:", err)
      alert(err.message || "Terjadi kesalahan saat login.")
    }
  }

  // 2. HANDLER SIGN UP MANUAL (REVISI: Sekarang terhubung ke Backend FastAPI)
  const handleSignUp = async (e) => {
    e.preventDefault()
    
    const formattedTelegram = signupTelegram.startsWith("@") ? signupTelegram : `@${signupTelegram}`

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullname: signupFullname,
          email: signupEmail,
          password: signupPassword,
          telegram: formattedTelegram
        })
      })

      const result = await response.json()

      if (response.ok) {
        alert("Pendaftaran Berhasil! Silakan login menggunakan akun Anda.")
        // Reset Form Sign Up
        setSignupFullname("")
        setSignupEmail("")
        setSignupPassword("")
        setSignupTelegram("")
        setActiveTab("login")
      } else {
        alert(result.detail || "Gagal melakukan pendaftaran.")
      }
    } catch (err) {
      console.error("Gagal Pendaftaran:", err)
      alert("Terjadi kesalahan jaringan saat mendaftar.")
    }
  }

  // 3. HANDLER GOOGLE LOGIN REAL
  const handleGoogleSuccess = async (credentialResponse) => {
    const tokenDariGoogle = credentialResponse.credential
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential: tokenDariGoogle })
      })
      
      const result = await response.json()
      
      if (result.error) {
        alert(result.error)
        return
      }

      if (result.is_new_user) {
        setGoogleUser({ email: result.email, name: result.name })
        setFullnameOnboarding(result.name)
        setIsOnboarding(true)
      } else {
        onLoginSuccess(result.is_admin, result.name)
      }
    } catch (err) {
      console.error("Gagal koneksi ke backend:", err)
      alert("Gagal terhubung ke server backend FastAPI.")
    }
  }

  // 4. FUNGSI MENYIMPAN DATA ONBOARDING TELEGRAM
  const handleCompleteOnboarding = async (e) => {
    e.preventDefault()
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/google/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: googleUser.email,
          fullname: fullnameOnboarding,
          telegram: telegramOnboarding.startsWith("@") ? telegramOnboarding : `@${telegramOnboarding}`
        })
      })
      
      const result = await response.json()
      
      if (response.ok) {
        alert("Pendaftaran berhasil! Akun Anda telah terintegrasi dengan Telegram EWS.")
        setIsOnboarding(false)
        onLoginSuccess(false, fullnameOnboarding) 
      } else {
        alert(result.detail || "Gagal menyimpan data pendaftaran.")
      }
    } catch (err) {
      console.error("Gagal menyimpan onboarding:", err)
      alert("Terjadi kesalahan jaringan saat mendaftar data Telegram.")
    }
  }

  // VIEW 1: FORM ONBOARDING TELEGRAM (JIKA USER GOOGLE BARU)
  if (isOnboarding) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F6F8] font-sans text-[#16425B] antialiased px-4 py-12">
        <Card className="w-full max-w-md border border-[#D9DCD6]/30 bg-white shadow-[0_8px_30px_rgb(0,0,0,0.03)] rounded-2xl overflow-hidden">
          <CardHeader className="space-y-2 text-center pt-8">
            <CardTitle className="text-xl font-extrabold tracking-tight text-[#16425B]">
              👋 Sedikit Lagi, Kak!
            </CardTitle>
            <CardDescription className="text-xs text-[#3A7CA5] font-medium max-w-[320px] mx-auto leading-relaxed">
              Akun Google <span className="font-semibold text-[#16425B]">{googleUser.email}</span> berhasil ditautkan. Lengkapi data berikut agar terintegrasi dengan Notifikasi Telegram EWS.
            </CardDescription>
          </CardHeader>
          <CardContent className="px-6 pb-6">
            <form onSubmit={handleCompleteOnboarding} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="ob-name" className="text-xs font-bold uppercase tracking-wider text-[#16425B]/80">Nama Lengkap</Label>
                <Input 
                  id="ob-name" 
                  type="text" 
                  value={fullnameOnboarding}
                  onChange={(e) => setFullnameOnboarding(e.target.value)}
                  className="rounded-xl border-[#D9DCD6]/60 focus-visible:ring-[#3A7CA5] text-sm py-5" 
                  required 
                />
              </div>
              
              <div className="space-y-1.5">
                <Label htmlFor="ob-telegram" className="text-xs font-bold uppercase tracking-wider text-[#16425B]/80">Username Telegram</Label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#3A7CA5] font-bold text-sm pointer-events-none">
                    @
                  </span>
                  <Input 
                    id="ob-telegram" 
                    type="text" 
                    value={telegramOnboarding}
                    onChange={(e) => setTelegramOnboarding(e.target.value)}
                    className="pl-8 rounded-xl border-[#D9DCD6]/60 focus-visible:ring-[#3A7CA5] placeholder:text-slate-400 text-sm py-5" 
                    placeholder="username_kamu" 
                    required 
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <Button 
                  type="button"
                  variant="outline"
                  onClick={() => setIsOnboarding(false)}
                  className="w-1/3 border-[#D9DCD6]/60 text-slate-500 font-bold uppercase tracking-wider py-5 rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Batal
                </Button>
                <Button 
                  type="submit" 
                  className="w-2/3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold uppercase tracking-wider py-5 rounded-xl text-xs shadow-md shadow-emerald-600/10 border-none cursor-pointer"
                >
                  Selesaikan Pendaftaran
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    )
  }

  // VIEW 2: FORM UTAMA LOGIN & SIGN UP
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F4F6F8] font-sans text-[#16425B] antialiased px-4 py-12">
      <Card className="w-full max-w-md border border-[#D9DCD6]/30 bg-white shadow-[0_8px_30px_rgb(0,0,0,0.03)] rounded-2xl overflow-hidden">
        
        {/* TAB SWITCHER */}
        <div className="grid grid-cols-2 border-b border-[#D9DCD6]/40 text-center bg-slate-50/50">
          <button
            onClick={() => setActiveTab("login")}
            className={`py-3.5 text-xs uppercase tracking-wider font-bold transition-all ${
              activeTab === "login"
                ? "border-b-2 border-[#3A7CA5] text-[#16425B] bg-white"
                : "text-[#3A7CA5] hover:text-[#16425B] hover:bg-slate-50"
            }`}
          >
            Masuk (Login)
          </button>
          <button
            onClick={() => setActiveTab("signup")}
            className={`py-3.5 text-xs uppercase tracking-wider font-bold transition-all ${
              activeTab === "signup"
                ? "border-b-2 border-[#3A7CA5] text-[#16425B] bg-white"
                : "text-[#3A7CA5] hover:text-[#16425B] hover:bg-slate-50"
            }`}
          >
            Daftar (Sign Up)
          </button>
        </div>

        {/* --- TAB LOGIN --- */}
        {activeTab === "login" && (
          <>
            <CardHeader className="space-y-2 text-center pt-8">
              <CardTitle className="text-2xl font-extrabold tracking-tight text-[#16425B]">
                Selamat Datang
              </CardTitle>
              <CardDescription className="text-xs text-[#3A7CA5] font-medium max-w-[280px] mx-auto leading-relaxed">
                Masukkan email dan password untuk mengakses visualisasi data dashboard
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5 px-6 pb-4">
              
              {/* TOGGLE USER / ADMIN */}
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#F4F6F8] rounded-xl border border-[#D9DCD6]/40">
                <button
                  type="button"
                  onClick={() => setChooseAdmin(false)}
                  className={`py-2 text-xs font-bold tracking-wide rounded-lg transition-all border-none cursor-pointer ${
                    !chooseAdmin
                      ? "bg-[#3A7CA5] text-white shadow-sm"
                      : "text-[#3A7CA5] hover:text-[#16425B]"
                  }`}
                >
                  Sebagai User
                </button>
                <button
                  type="button"
                  onClick={() => setChooseAdmin(true)}
                  className={`py-2 text-xs font-bold tracking-wide rounded-lg transition-all border-none cursor-pointer ${
                    chooseAdmin
                      ? "bg-[#16425B] text-white shadow-sm"
                      : "text-[#3A7CA5] hover:text-[#16425B]"
                  }`}
                >
                  Sebagai Admin
                </button>
              </div>

              <form onSubmit={handleLogin} className="space-y-4 pt-2">
                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-xs font-bold uppercase tracking-wider text-[#16425B]/80">Email</Label>
                  <Input 
                    id="email" 
                    type="email" 
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="nama@email.com" 
                    className="rounded-xl border-[#D9DCD6]/60 focus-visible:ring-[#3A7CA5] placeholder:text-slate-400 text-sm py-5" 
                    required 
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="password" className="text-xs font-bold uppercase tracking-wider text-[#16425B]/80">Password</Label>
                  <Input 
                    id="password" 
                    type="password" 
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••" 
                    className="rounded-xl border-[#D9DCD6]/60 focus-visible:ring-[#3A7CA5] placeholder:text-slate-400 text-sm py-5" 
                    required 
                  />
                </div>
                <Button 
                  type="submit" 
                  className={`w-full font-bold uppercase tracking-wider py-5 rounded-xl text-xs shadow-md transition-all mt-4 text-white border-none cursor-pointer ${
                    chooseAdmin 
                      ? "bg-[#16425B] hover:bg-[#16425B]/90 shadow-[#16425B]/10" 
                      : "bg-[#3A7CA5] hover:bg-[#2F6690] shadow-[#3A7CA5]/10"
                  }`}
                >
                  Masuk sebagai {chooseAdmin ? "Admin" : "User"}
                </Button>
              </form>

              <div className="relative flex items-center justify-center py-2 text-[10px] font-bold uppercase tracking-widest text-[#3A7CA5]/60">
                <div className="absolute w-full border-t border-[#D9DCD6]/40"></div>
                <span className="relative bg-white px-3">atau</span>
              </div>

              <div className="flex justify-center w-full my-2">
                <GoogleLogin
                  onSuccess={handleGoogleSuccess}
                  onError={() => alert("Autentikasi Google gagal.")}
                  theme="outline"
                  size="large"
                />
              </div>
            </CardContent>
          </>
        )}

        {/* --- TAB SIGN UP --- */}
        {activeTab === "signup" && (
          <>
            <CardHeader className="space-y-2 text-center pt-8">
              <CardTitle className="text-2xl font-extrabold tracking-tight text-[#16425B]">
                Buat Akun Baru
              </CardTitle>
              <CardDescription className="text-xs text-[#3A7CA5] font-medium max-w-[280px] mx-auto leading-relaxed">
                Pendaftaran khusus untuk Akun Monitor (User) sistem kebencanaan
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5 px-6 pb-4">
              <form onSubmit={handleSignUp} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="fullname" className="text-xs font-bold uppercase tracking-wider text-[#16425B]/80">Nama Lengkap</Label>
                  <Input 
                    id="fullname" 
                    type="text" 
                    value={signupFullname}
                    onChange={(e) => setSignupFullname(e.target.value)}
                    placeholder="Nama Lengkap Anda" 
                    className="rounded-xl border-[#D9DCD6]/60 focus-visible:ring-[#3A7CA5] placeholder:text-slate-400 text-sm py-5" 
                    required 
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="signup-email" className="text-xs font-bold uppercase tracking-wider text-[#16425B]/80">Email</Label>
                  <Input 
                    id="signup-email" 
                    type="email" 
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    placeholder="nama@email.com" 
                    className="rounded-xl border-[#D9DCD6]/60 focus-visible:ring-[#3A7CA5] placeholder:text-slate-400 text-sm py-5" 
                    required 
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="signup-password" className="text-xs font-bold uppercase tracking-wider text-[#16425B]/80">Password</Label>
                  <Input 
                    id="signup-password" 
                    type="password" 
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    placeholder="••••••••" 
                    className="rounded-xl border-[#D9DCD6]/60 focus-visible:ring-[#3A7CA5] placeholder:text-slate-400 text-sm py-5" 
                    required 
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="telegram" className="text-xs font-bold uppercase tracking-wider text-[#16425B]/80">Username Telegram</Label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#3A7CA5] font-bold text-sm pointer-events-none">
                      @
                    </span>
                    <Input 
                      id="telegram" 
                      type="text" 
                      value={signupTelegram}
                      onChange={(e) => setSignupTelegram(e.target.value)}
                      className="pl-8 rounded-xl border-[#D9DCD6]/60 focus-visible:ring-[#3A7CA5] placeholder:text-slate-400 text-sm py-5" 
                      placeholder="username_kamu" 
                      required 
                    />
                  </div>
                </div>
                <Button 
                  type="submit" 
                  className="w-full bg-[#3A7CA5] hover:bg-[#2F6690] text-white font-bold uppercase tracking-wider py-5 rounded-xl text-xs shadow-md shadow-[#3A7CA5]/10 mt-6 border-none cursor-pointer"
                >
                  Daftar Akun
                </Button>
              </form>

              <div className="relative flex items-center justify-center py-2 text-[10px] font-bold uppercase tracking-widest text-[#3A7CA5]/60">
                <div className="absolute w-full border-t border-[#D9DCD6]/40"></div>
                <span className="relative bg-white px-3">atau</span>
              </div>

              <div className="flex justify-center w-full my-2">
                <GoogleLogin
                  onSuccess={handleGoogleSuccess}
                  onError={() => alert("Autentikasi Google gagal.")}
                  theme="outline"
                  size="large"
                  width="100%"
                />
              </div>
            </CardContent>
          </>
        )}
        
        <div className="text-center pb-6 pt-4 bg-slate-50/30 border-t border-[#D9DCD6]/20">
          <button 
            onClick={onBackToDashboard} 
            className="text-xs font-bold tracking-wide text-[#3A7CA5] hover:text-[#16425B] underline underline-offset-4 transition-colors bg-transparent border-none cursor-pointer"
          >
            ← Kembali ke Dashboard Utama
          </button>
        </div>

      </Card>
    </div>
  )
}