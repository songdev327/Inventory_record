import React, { useEffect, useState, useMemo } from "react";
import axios from "axios";
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,   // 🆕 เพิ่ม PointElement สำหรับกราฟเส้น
    LineElement,    // 🆕 เพิ่ม LineElement แทน BarElement
    Title,
    Tooltip,
    Legend,
    Filler          // 🆕 สำหรับทำพื้นที่ใต้กราฟ (Optional)
} from 'chart.js';
import { Line } from 'react-chartjs-2'; // 🆕 เปลี่ยนจาก Bar เป็น Line

// 🚨 ลงทะเบียน Components สำหรับ Line Chart
ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

export default function PrsList() {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedProcess, setSelectedProcess] = useState("All"); 
    
    const [isMoNoFilterOpen, setIsMoNoFilterOpen] = useState(false);
    const [selectedMoNoPrefixes, setSelectedMoNoPrefixes] = useState([]);
    const [isModelFilterOpen, setIsModelFilterOpen] = useState(false);
    const [selectedModels, setSelectedModels] = useState([]);

    const fetchPrslist = async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await axios.get("http://localhost:3005/api/prslist");
            let prsData = res.data;

            if (res.data && typeof res.data === 'object' && 'Data' in res.data && Array.isArray(res.data.Data)) {
                prsData = res.data.Data;
            }

            if (Array.isArray(prsData)) {
                const cleanData = prsData.map(item => ({
                    ...item,
                    OK_QTY: parseInt(item.OK_QTY, 10) || 0,
                    PROCESS_NAME: item.PROCESS_NAME || "N/A",
                    MO_NO: item.MO_NO || "",
                    MODEL: item.MODEL || "Unknown",
                    PRODUCTION_DATE: item.PRODUCTION_DATE || "Unknown"
                }));
                setData(cleanData);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPrslist();
    }, []);

    // Filter Logic (เหมือนเดิม)
    const availableModels = useMemo(() => {
        const dataToFilter = selectedProcess === "All" ? data : data.filter(item => item.PROCESS_NAME === selectedProcess);
        const models = new Set(dataToFilter.map(item => item.MODEL).filter(Boolean));
        return Array.from(models).sort();
    }, [data, selectedProcess]);

    const filteredData = useMemo(() => {
        let result = data;
        if (selectedProcess !== "All") result = result.filter(item => item.PROCESS_NAME === selectedProcess);
        if (selectedMoNoPrefixes.length > 0) {
            result = result.filter(item => selectedMoNoPrefixes.includes(item.MO_NO.substring(0, 3)));
        }
        if (selectedModels.length > 0) result = result.filter(item => selectedModels.includes(item.MODEL));
        return result;
    }, [data, selectedProcess, selectedMoNoPrefixes, selectedModels]);

    // 🌟 1. ปรับปรุงข้อมูลสำหรับกราฟเส้น 🌟
    const chartData = useMemo(() => {
        const groupedData = filteredData.reduce((acc, item) => {
            const date = item.PRODUCTION_DATE && item.PRODUCTION_DATE !== "Unknown" 
                         ? item.PRODUCTION_DATE.split('T')[0] 
                         : "Unknown Date";
            acc[date] = (acc[date] || 0) + item.OK_QTY;
            return acc;
        }, {});

        const sortedDates = Object.keys(groupedData).sort();
        const quantities = sortedDates.map(date => groupedData[date]);

        return {
            labels: sortedDates, 
            datasets: [
                {
                    label: "OK Quantity (OK_QTY)",
                    data: quantities, 
                    fill: true,                     // เติมสีใต้เส้น
                    backgroundColor: "rgba(75, 192, 192, 0.2)", 
                    borderColor: "rgba(75, 192, 192, 1)",
                    borderWidth: 3,
                    tension: 0.3,                   // ความโค้งของเส้น (0 = เส้นตรง)
                    pointRadius: 5,                 // ขนาดจุดข้อมูล
                    pointBackgroundColor: "rgba(75, 192, 192, 1)",
                    pointHoverRadius: 8,
                },
            ],
        };
    }, [filteredData]); 

    // 🌟 2. ปรับปรุง Options 🌟
    const chartOptions = useMemo(() => ({
        responsive: true,
        maintainAspectRatio: false, 
        interaction: {
            mode: 'index',
            intersect: false,               // ช่วยให้เอาเมาส์จ่อใกล้ๆ แล้วขึ้น Tooltip ได้เลย
        },
        plugins: {
            legend: { position: "top" },
            title: {
                display: true,
                text: `Production Trend by Date (Process: ${selectedProcess})`,
                font: { size: 18 }
            },
        },
        scales: {
            x: { 
                title: { display: true, text: "PRODUCTION DATE" },
                grid: { display: false }    // ปิดเส้นตารางแนวตั้งเพื่อให้ดูสะอาดขึ้น
            },
            y: { 
                beginAtZero: true, 
                title: { display: true, text: "TOTAL OK_QTY" } 
            },
        },
    }), [selectedProcess]); 

    return (
        <div style={{ padding: "20px", fontFamily: "sans-serif" }}>
            <h2>📈 Production Trend (Line Chart)</h2>

            {/* Filter UI (เหมือนเดิม) */}
            {!loading && data.length > 0 && (
                <div style={{ marginBottom: "30px", padding: "15px", border: "1px solid #e0e0e0", borderRadius: "8px", backgroundColor: "#f9f9f9", display: "flex", flexWrap: "wrap", gap: "15px", alignItems: "center" }}>
                    <select value={selectedProcess} onChange={(e) => { setSelectedProcess(e.target.value); setSelectedModels([]); setSelectedMoNoPrefixes([]); }} style={{ padding: "8px", borderRadius: "5px" }}>
                        {["All", ...Array.from(new Set(data.map(i => i.PROCESS_NAME))).sort()].map(name => (
                            <option key={name} value={name}>{name}</option>
                        ))}
                    </select>

                    <button onClick={() => setIsModelFilterOpen(!isModelFilterOpen)} style={{ padding: "8px" }}>
                        Filter Model ({selectedModels.length})
                    </button>
                    {isModelFilterOpen && (
                        <div style={{ position: 'absolute', top: '160px', zIndex: 10, background: 'white', border: '1px solid #ccc', padding: '10px', maxHeight: '200px', overflowY: 'auto' }}>
                             {availableModels.map(model => (
                                <div key={model}>
                                    <input type="checkbox" checked={selectedModels.includes(model)} onChange={() => setSelectedModels(prev => prev.includes(model) ? prev.filter(m => m !== model) : [...prev, model])} /> {model}
                                </div>
                             ))}
                        </div>
                    )}
                    
                    <span>Records: <strong>{filteredData.length}</strong></span>
                </div>
            )}
            
            {/* 🌟 แสดงกราฟเส้น 🌟 */}
            {!loading && !error && filteredData.length > 0 && (
                <div style={{ width: '100%', height: '500px', padding: '20px', boxShadow: '0 4px 8px rgba(0,0,0,0.1)', borderRadius: '8px', backgroundColor: 'white' }}>
                    <Line data={chartData} options={chartOptions} />
                </div>
            )}
        </div>
    );
}