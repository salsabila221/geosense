import { useState, useEffect } from "react"
import Header from "@/components/layout/Header"
import HeroSection from "@/components/dashboard/HeroSection"
import LiveMap from "@/components/dashboard/LiveMap"
import VibrationChart from "@/components/dashboard/VibrationChart"
import Footer from "@/components/layout/Footer"
import AuthPage from "@/components/auth/AuthPage"
import { Button } from "@/components/ui/button"

// --- URL BACKEND HUGGING FACE KAMU ---
const API_BASE_URL = "https://aruuna-geosense-backend.hf.space"
const WS_BASE_URL = "wss://aruuna-geosense-backend.hf.space/ws/telemetry"

export default function App() {
  const [isAdmin, setIsAdmin] = useState(false)
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [currentPage, setCurrentPage] = useState("dashboard")
  
  const [userName, setUserName] = useState("")
  
  const [systemStatus, setSystemStatus] = useState("Aman")
  const [lastUpdated, setLastUpdated] = useState("Menghubungkan ke server...")
  
  // State data grafik & getaran real-time
  const [chartData, setChartData] = useState([0, 0, 0, 0, 0, 0, 0, 0, 0, 0])
  const [liveVibration, setLiveVibration] = useState(0.0)
  const [mlActivity, setMlActivity] = useState("-")
  
  // Custom Modal State
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [pendingStatus, setPendingStatus] = useState("")

  const [users, setUsers] = useState([
    { id: 1, name: "Salsabila Wiryawan", email: "salsa@email.com", telegram: "@salsawrywn" },
    { id: 2, name: "Rian Aditya", email: "rian@email.com", telegram: "@rian_adit" },
  ])

  // ================= PIPELINE NATIVE WEBSOCKET (FASTAPI HUGGING FACE) =================
  useEffect(() => {
    // Connect ke WebSocket FastAPI
    const ws = new WebSocket(WS_BASE_URL)

    ws.onopen = () => {
      console.log("⚡ Terhubung ke FastAPI Backend via WebSocket")
      setLastUpdated("Terhubung ke Server")
    }

    ws.onmessage = (event) => {
      try {
        const dataFromServer = JSON.parse(event.data)
        
        // 1. Update Status Kebencanaan (Aman / Siaga / Warning)
        if (dataFromServer.status) {
          setSystemStatus(dataFromServer.status)
        }

        // 2. Format Timestamp Update
        const dateObj = dataFromServer.timestamp 
          ? new Date(dataFromServer.timestamp * 1000) 
          : new Date()
        const timeStr = dateObj.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
        setLastUpdated(`Live Sensor • ${timeStr} WIB`)

        // 3. Update Nilai Getaran & Streaming Chart Data
        if (dataFromServer.vibration !== undefined) {
          const ampVal = parseFloat(dataFromServer.vibration)
          setLiveVibration(ampVal)

          // Masukkan data baru ke antrean grafik (Simpan 10 data terakhir)
          setChartData((prevData) => {
            const updated = [...prevData, ampVal]
            return updated.slice(-10)
          })
        }

      } catch (error) {
        console.error("Gagal membaca payload data:", error)
      }
    }

    ws.onerror = (err) => {
      console.error("⚠️ WebSocket Error:", err)
      setLastUpdated("Error Server")
    }

    ws.onclose = () => {
      console.warn("⚠️ Koneksi ke server terputus")
      setLastUpdated("Server Offline")
    }

    return () => {
      ws.close()
    }
  }, [])

  const handleStatusClick = (targetStatus) => {
    if (targetStatus === "Aman") {
      executeStatusUpdate("Aman")
    } else {
      setPendingStatus(targetStatus)
      setIsConfirmOpen(true)
    }
  }

  // ================= SINKRONISASI API OVERRIDE KE BACKEND FASTAPI =================
  const executeStatusUpdate = async (status) => {
    setIsConfirmOpen(false)
    
    const now = new Date()
    const timeString = now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
    
    // Optimistic UI update
    setSystemStatus(status)
    setLastUpdated(`Dipaksa Admin • ${timeString} WIB`)
    
    try {
      // Tembak API Backend FastAPI di Hugging Face
      await fetch(`${API_BASE_URL}/api/admin/override?status=${status}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      })
    } catch (err) {
      console.error("Gagal mengirim perintah override ke backend:", err)
    }
  }

  const handleLoginSuccess = (roleIsAdmin, name) => {
    setIsAdmin(roleIsAdmin)
    setUserName(name || "User")
    setIsLoggedIn(true)
    setCurrentPage("dashboard")
  }

  const handleLogout = () => {
    setIsAdmin(false)
    setIsLoggedIn(false)
    setUserName("")
    setCurrentPage("dashboard")
    executeStatusUpdate("Aman") 
  }

  if (currentPage === "login" || currentPage === "signup") {
    return (
      <AuthPage 
        initialTab={currentPage} 
        onLoginSuccess={handleLoginSuccess}
        onBackToDashboard={() => setCurrentPage("dashboard")}
      />
    )
  }

  return (
    <div className="min-h-screen bg-[#F4F6F8] font-sans text-[#16425B] antialiased selection:bg-[#81C3D7]/30">
      
      <Header 
        isLoggedIn={isLoggedIn} 
        isAdmin={isAdmin} 
        userName={userName}
        onNavigate={setCurrentPage} 
        onLogout={handleLogout} 
      />

      <main className="mx-auto max-w-7xl px-4 sm:px-6 pt-36 pb-12">
        
        <HeroSection status={systemStatus} lastUpdated={lastUpdated} />

        {/* ================= ADMIN CONTROL OVERRIDE ================= */}
        {isLoggedIn && isAdmin && (
          <section className="mb-6 p-5 rounded-2xl bg-white border border-[#D9DCD6]/30 shadow-[0_8px_30px_rgb(0,0,0,0.02)] flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider text-[#16425B]">
                Admin Control: Emergency Override
              </h4>
              <p className="text-xs text-[#3A7CA5] mt-1">
                Paksa perubahan status kebencanaan sistem. Hasil override akan disebarkan langsung ke seluruh user.
              </p>
            </div>
            
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => handleStatusClick("Aman")}
                className={`text-xs font-bold uppercase tracking-wider px-4 py-2 rounded-xl transition-all shadow-sm ${
                  systemStatus === "Aman"
                    ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                ✅ Set Aman
              </Button>
              
              <Button
                onClick={() => handleStatusClick("Siaga")}
                className={`text-xs font-bold uppercase tracking-wider px-4 py-2 rounded-xl transition-all shadow-sm ${
                  systemStatus === "Siaga"
                    ? "bg-amber-500 text-white shadow-md shadow-amber-500/20"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                ⚠️ Set Siaga
              </Button>
              
              <Button
                onClick={() => handleStatusClick("Warning")}
                className={`text-xs font-bold uppercase tracking-wider px-4 py-2 rounded-xl transition-all shadow-sm ${
                  systemStatus === "Warning"
                    ? "bg-red-600 text-white shadow-md shadow-red-600/20 animate-pulse"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                🚨 Set Warning
              </Button>
            </div>
          </section>
        )}

        {/* GRID DASHBOARD MAP & CHART */}
        <section className="grid gap-6 lg:grid-cols-12 items-stretch">
          <div className={isLoggedIn && isAdmin ? "lg:col-span-7 flex flex-col" : "lg:col-span-12 flex flex-col"}>
            <LiveMap isAdmin={isLoggedIn && isAdmin} />
          </div>

          {isLoggedIn && isAdmin && (
            <div className="lg:col-span-5 flex flex-col">
              <VibrationChart 
                chartData={chartData} 
                vibration={liveVibration} 
                activity={mlActivity} 
              />
            </div>
          )}
        </section>

        {/* USER MANAGEMENT */}
        {isLoggedIn && isAdmin && (
          <section className="mt-8 rounded-2xl bg-white border border-[#D9DCD6]/30 shadow-[0_8px_30px_rgb(0,0,0,0.02)] overflow-hidden">
            <div className="p-6 border-b border-[#D9DCD6]/40 bg-slate-50/50">
              <h3 className="text-base font-bold text-[#16425B]">User Management</h3>
              <p className="text-xs text-[#3A7CA5] font-medium mt-0.5">
                Daftar akun monitor (User) yang terintegrasi dengan notifikasi bot Telegram
              </p>
            </div>
            <div className="p-6 overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-[#D9DCD6]/60 text-[#3A7CA5] text-xs font-bold uppercase tracking-wider">
                    <th className="pb-3 pl-2">Nama</th>
                    <th className="pb-3">Email</th>
                    <th className="pb-3 pr-2">ID Telegram</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9DCD6]/30 text-[#16425B]">
                  {users.map((user) => (
                    <tr key={user.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3.5 pl-2 font-semibold">{user.name}</td>
                      <td className="py-3.5">{user.email}</td>
                      <td className="py-3.5 pr-2 font-mono text-xs text-[#2F6690]">{user.telegram}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

      </main>

      {/* CUSTOM MODAL POP-UP KONFIRMASI */}
      {isConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
            onClick={() => setIsConfirmOpen(false)}
          />
          
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-[#D9DCD6]/40 transform transition-all animate-in fade-in-50 zoom-in-95 duration-150">
            <div className="flex flex-col">
              <h3 className="text-base font-bold text-[#16425B] flex items-center gap-2">
                {pendingStatus === "Warning" ? "🚨 Konfirmasi Status Warning" : "⚠️ Konfirmasi Status Siaga"}
              </h3>
              <p className="text-xs text-[#3A7CA5] font-medium mt-3 leading-relaxed">
                Apakah Anda yakin ingin mengubah status sistem menjadi{" "}
                <span className={`font-bold uppercase ${pendingStatus === "Warning" ? "text-red-600" : "text-amber-500"}`}>
                  {pendingStatus}
                </span>
                ? Aksi ini akan mengubah tampilan utama dashboard publik dan memicu pengiriman broadcast notifikasi darurat.
              </p>
            </div>
            
            <div className="mt-6 flex flex-row items-center justify-end gap-2">
              <button 
                type="button"
                onClick={() => setIsConfirmOpen(false)}
                className="text-xs font-bold text-slate-500 bg-slate-100 hover:bg-slate-200 rounded-xl px-4 py-2 transition-colors cursor-pointer border-none"
              >
                Batalkan
              </button>
              <button
                type="button"
                onClick={() => executeStatusUpdate(pendingStatus)}
                className={`text-xs font-bold text-white rounded-xl px-5 py-2 transition-all cursor-pointer border-none shadow-sm ${
                  pendingStatus === "Warning" 
                    ? "bg-red-600 hover:bg-red-700 shadow-red-600/10" 
                    : "bg-amber-500 hover:bg-amber-600 shadow-amber-500/10"
                }`}
              >
                Ya, Lanjutkan
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  )
}