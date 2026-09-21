import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
} from "chart.js"
import { Line } from "react-chartjs-2"
import { Badge } from "@/components/ui/badge"

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend)

export default function VibrationChart({
  chartData = [],
  vibration = 0,
  activity = "-",
}) {
  // Guard clause: Pastikan chartData berupa array dan tidak kosong
  const safeData =
    Array.isArray(chartData) && chartData.length > 0
      ? chartData
      : [0, 0, 0, 0, 0, 0]

  // Label sumbu X dinamis berdasarkan jumlah titik data (T-5s, T-4s, ..., T-0s)
  const labels = safeData.map((_, i) => `T-${safeData.length - 1 - i}s`)

  const data = {
    labels: labels,
    datasets: [
      {
        label: "Getaran tanah (peak to peak)",
        data: safeData,
        borderColor: "#2F6690",
        backgroundColor: "rgba(129, 195, 215, 0.2)",
        borderWidth: 2.5,
        tension: 0.35,
        pointRadius: 4,
        pointBackgroundColor: "#16425B",
        pointBorderColor: "white",
        pointBorderWidth: 1.5,
      },
    ],
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false, // Dimatikan agar pergerakan grafik realtime mulus
    plugins: { legend: { display: false } },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: "#3A7CA5", font: { size: 11 } },
      },
      y: {
        beginAtZero: true,
        grid: { color: "#EBF0F3" },
        ticks: { color: "#3A7CA5", font: { size: 11 } },
      },
    },
  }

  return (
    <div className="rounded-2xl bg-white shadow-[0_8px_30px_rgb(0,0,0,0.02)] border border-[#D9DCD6]/30 overflow-hidden flex flex-col h-full flex-1">
      <div className="flex h-20 items-center justify-between border-b border-[#D9DCD6]/40 px-6 bg-slate-50/50 flex-shrink-0">
        <div>
          <h3 className="text-base font-bold text-[#16425B]">
            Grafik Getaran Tanah Realtime
          </h3>
          <p className="text-xs text-[#3A7CA5] font-medium mt-0.5">
            Nilai:{" "}
            <span className="font-bold text-[#16425B]">
              {typeof vibration === "number" ? vibration.toFixed(2) : vibration} mV
            </span>
            <span className="mx-1.5 text-slate-300">•</span>
            Aktivitas ML:{" "}
            <span className="font-bold uppercase text-[#16425B]">
              {activity}
            </span>
          </p>
        </div>
        <Badge className="bg-[#81C3D7]/20 text-[#2F6690] border border-[#81C3D7]/40 shadow-none px-2.5 py-0.5 animate-pulse">
          Live Stream
        </Badge>
      </div>

      <div className="p-5 flex-1 min-h-[380px]">
        <div className="h-full w-full">
          <Line data={data} options={options} />
        </div>
      </div>
    </div>
  )
}