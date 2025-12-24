import React, { useEffect, useState, useMemo } from "react";
import axios from "axios";

// นำเข้า Chart Components และ Register Controllers/Elements
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

// ลงทะเบียน Components ที่จำเป็นสำหรับ Chart.js
ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend
);

// 🚨 กำหนดชื่อ Process ที่ต้องการ Fix สำหรับกราฟ
const FIXED_PROCESS_FOR_CHART = "VISUAL"; 

export default function PrsList() {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    
    // State สำหรับ Dropdown Filter
    const [selectedProcess, setSelectedProcess] = useState("All"); 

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
                    PROCESS_NAME: item.PROCESS_NAME || "N/A" 
                }));
                
                setData(cleanData);
            } else {
                setData([]);
                setError("Data format error: Response is not a valid list.");
            }

        } catch (err) {
            const errorMessage = err.response ? 
                `API Error (${err.response.status}): ${err.response.data}` : 
                `Network Error: ${err.message}`;
            setError(errorMessage);
            setData([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPrslist();
    }, []);

    // 1. ดึงรายการ PROCESS_NAME ที่ไม่ซ้ำกันสำหรับ Filter Dropdown
    const processNames = useMemo(() => {
        const names = new Set(data.map(item => item.PROCESS_NAME).filter(Boolean));
        return ["All", ...Array.from(names).sort()];
    }, [data]);

    // 2. ข้อมูลที่ถูกกรองตาม selectedProcess (ใช้สำหรับการแสดงผลอื่นๆ หากมี)
    const filteredData = useMemo(() => {
        if (selectedProcess === "All") {
            return data;
        }
        return data.filter(item => item.PROCESS_NAME === selectedProcess);
    }, [data, selectedProcess]);

    const handleProcessChange = (event) => {
        setSelectedProcess(event.target.value);
    };

    // 🌟 LOGIC การประมวลผลข้อมูลสำหรับกราฟ (Fixed PROCESS_NAME="VISUAL") 🌟
    const chartData = useMemo(() => {
        // 1. กรองข้อมูลดิบ (data) เฉพาะ PROCESS_NAME ที่กำหนด ("VISUAL")
        const visualData = data.filter(item => item.PROCESS_NAME === FIXED_PROCESS_FOR_CHART);

        // 2. รวมกลุ่ม (Group) และรวมยอด (Sum) OK_QTY ตาม MODEL
        const groupedData = visualData.reduce((acc, item) => {
            const model = item.MODEL || "Unknown Model"; 
            const quantity = item.OK_QTY;

            acc[model] = (acc[model] || 0) + quantity;
            return acc;
        }, {});

        // 3. เตรียมข้อมูลในรูปแบบ Chart.js
        const models = Object.keys(groupedData);
        const quantities = Object.values(groupedData);

        return {
            labels: models, // แกน X: ชื่อ MODEL
            datasets: [
                {
                    label: "OK Quantity (OK_QTY)",
                    data: quantities, // แกน Y: ผลรวม OK_QTY
                    // ใช้สีที่แตกต่างเพื่อเน้นว่าข้อมูลถูก Fix ไว้
                    backgroundColor: "rgba(153, 102, 255, 0.8)", 
                    borderColor: "rgba(153, 102, 255, 1)",
                    borderWidth: 1,
                },
            ],
            rawCount: visualData.length // จำนวนข้อมูลดิบที่ใช้สำหรับกราฟ
        };
    }, [data]); // Dependency คือ 'data' (ข้อมูลดิบทั้งหมด)

    // 🌟 Options สำหรับ Chart.js (Title ถูก Fix) 🌟
    const chartOptions = useMemo(() => ({
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { position: "top" },
            title: {
                display: true,
                // 🚨 แก้ไข Title ให้ชัดเจนว่าใช้ข้อมูล VISUAL
                text: `Total OK Quantity by Model (Fixed Process: ${FIXED_PROCESS_FOR_CHART})`, 
                font: { size: 18 }
            },
            tooltip: { 
                callbacks: {
                    label: (context) => {
                        let label = context.dataset.label || '';
                        if (label) { label += ': '; }
                        if (context.parsed.y !== null) {
                            label += new Intl.NumberFormat('en-US').format(context.parsed.y);
                        }
                        return label;
                    }
                }
            }
        },
        scales: {
            x: {
                title: { display: true, text: "MODEL", font: { size: 16 } },
            },
            y: {
                beginAtZero: true,
                title: { display: true, text: "OK_QTY (Total)", font: { size: 16 } },
                ticks: {
                    callback: (value) => new Intl.NumberFormat('en-US').format(value),
                },
            },
        },
    }), []); // Options ไม่ต้องเปลี่ยนตาม selectedProcess อีกแล้ว

    return (
        <div style={{ padding: "20px" }}>
            <h2>📊 Prslist Production Summary</h2>

            {loading && <p>กำลังโหลดข้อมูล...</p>}
            {error && <p style={{ color: "red" }}>❌ Error: {error}</p>}

            {/* Dropdown Filter Component */}
            {!loading && data.length > 0 && (
                <div style={{ 
                    marginBottom: "30px", 
                    padding: "15px", 
                    border: "1px solid #e0e0e0", 
                    borderRadius: "8px",
                    backgroundColor: "#f9f9f9",
                    display: "flex",
                    alignItems: "center"
                }}>
                    <label htmlFor="process-filter" style={{ 
                        marginRight: "15px", 
                        fontWeight: "bold", 
                        color: "#333",
                        fontSize: "1.1em"
                    }}>
                        Filter by Process Name:
                    </label>
                    <select
                        id="process-filter"
                        value={selectedProcess}
                        onChange={handleProcessChange}
                        style={{ 
                            padding: "10px 15px", 
                            borderRadius: "5px", 
                            minWidth: "220px", 
                            border: "1px solid #ccc",
                            fontSize: "1em"
                        }}
                    >
                        {processNames.map(name => (
                            <option key={name} value={name}>
                                {name === "All" ? "All Processes (สำหรับตาราง)" : name}
                            </option>
                        ))}
                    </select>
                    <span style={{ marginLeft: "20px", color: "#d9534f", fontWeight: "bold" }}>
                        **หมายเหตุ: ข้อมูลกราฟแท่งถูก FIX ให้ใช้เฉพาะ PROCESS_NAME = "{FIXED_PROCESS_FOR_CHART}"**
                    </span>
                    <span style={{ marginLeft: "20px", color: "#555", fontSize: "0.95em" }}>
                        (กราฟแสดงผลรวม {chartData.rawCount} รายการ, แบ่งตาม {chartData.labels.length} Model)
                    </span>
                </div>
            )}
            
            {/* 🌟 ส่วนแสดงกราฟ 🌟 */}
            {!loading && !error && chartData.labels.length > 0 ? (
                <div style={{ 
                    width: '100%', 
                    height: '500px', 
                    marginBottom: '40px', 
                    padding: '20px', 
                    boxShadow: '0 4px 8px rgba(0,0,0,0.1)', 
                    borderRadius: '8px', 
                    backgroundColor: 'white' 
                }}>
                    <Bar data={chartData} options={chartOptions} />
                </div>
            ) : (
                !loading && <p style={{ textAlign: "center", color: "#888", fontSize: "1.2em", marginTop: "50px" }}>
                    🤔 ไม่พบข้อมูลสำหรับ Process Name: **{FIXED_PROCESS_FOR_CHART}** ที่จะใช้สร้างกราฟ
                </p>
            )}
        </div>
    );
}