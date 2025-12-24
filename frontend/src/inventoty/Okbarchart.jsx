import React, { useEffect, useState, useMemo } from "react";
import axios from "axios";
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

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend
);

export default function PrsList() {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedProcess, setSelectedProcess] = useState("All"); 
    
    // Filters State
    const [isMoNoFilterOpen, setIsMoNoFilterOpen] = useState(false);
    const [selectedMoNoPrefixes, setSelectedMoNoPrefixes] = useState([]);
    const [isModelFilterOpen, setIsModelFilterOpen] = useState(false); // 🆕
    const [selectedModels, setSelectedModels] = useState([]); // 🆕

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
                    MODEL: item.MODEL || "Unknown", // 🆕
                    PRODUCTION_DATE: item.PRODUCTION_DATE || "Unknown"
                }));
                setData(cleanData);
            } else {
                setData([]);
                setError("Data format error.");
            }
        } catch (err) {
            setError(err.message);
            setData([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPrslist();
    }, []);

    // รายชื่อ Process ทั้งหมด
    const processNames = useMemo(() => {
        const names = new Set(data.map(item => item.PROCESS_NAME).filter(Boolean));
        return ["All", ...Array.from(names).sort()];
    }, [data]);

    // รายชื่อ Model ทั้งหมด (เปลี่ยนตาม Process ที่เลือก) 🆕
    const availableModels = useMemo(() => {
        const dataToFilter = selectedProcess === "All" ? data : data.filter(item => item.PROCESS_NAME === selectedProcess);
        const models = new Set(dataToFilter.map(item => item.MODEL).filter(Boolean));
        return Array.from(models).sort();
    }, [data, selectedProcess]);

    // รายชื่อ MO_NO Prefix (เปลี่ยนตาม Process ที่เลือก)
    const moNoPrefixes = useMemo(() => {
        const dataToFilter = selectedProcess === "All" ? data : data.filter(item => item.PROCESS_NAME === selectedProcess);
        const prefixes = new Set(dataToFilter.map(item => item.MO_NO ? item.MO_NO.substring(0, 3) : null).filter(Boolean));
        return Array.from(prefixes).sort();
    }, [data, selectedProcess]); 

    // 🌟 Logic การกรองข้อมูล (รวม Process + MO_NO + Model) 🌟
    const filteredData = useMemo(() => {
        let result = data;
        
        if (selectedProcess !== "All") {
            result = result.filter(item => item.PROCESS_NAME === selectedProcess);
        }
        
        if (selectedMoNoPrefixes.length > 0) {
            result = result.filter(item => {
                const prefix = item.MO_NO ? item.MO_NO.substring(0, 3) : null;
                return selectedMoNoPrefixes.includes(prefix);
            });
        }

        if (selectedModels.length > 0) { // 🆕 กรองตาม Model
            result = result.filter(item => selectedModels.includes(item.MODEL));
        }

        return result;
    }, [data, selectedProcess, selectedMoNoPrefixes, selectedModels]); 

    const chartData = useMemo(() => {
        const groupedData = filteredData.reduce((acc, item) => {
            const date = item.PRODUCTION_DATE && item.PRODUCTION_DATE !== "Unknown" 
                         ? item.PRODUCTION_DATE.split('T')[0] 
                         : "Unknown Date";
            const quantity = item.OK_QTY;
            acc[date] = (acc[date] || 0) + quantity;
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
                    backgroundColor: "rgba(54, 162, 235, 0.8)", 
                    borderColor: "rgba(54, 162, 235, 1)",
                    borderWidth: 1,
                },
            ],
        };
    }, [filteredData]); 

    const chartOptions = useMemo(() => ({
        responsive: true,
        maintainAspectRatio: false, 
        plugins: {
            legend: { position: "top" },
            title: {
                display: true,
                text: `Total OK Quantity by Date (Process: ${selectedProcess})`,
                font: { size: 18 }
            },
        },
        scales: {
            x: { title: { display: true, text: "PRODUCTION DATE" } },
            y: { beginAtZero: true, title: { display: true, text: "OK_QTY" } },
        },
    }), [selectedProcess]); 

    return (
        <div style={{ padding: "20px", fontFamily: "Arial, sans-serif" }}>
            <h2>📊 Prslist Production Summary</h2>

            {loading && <p>กำลังโหลดข้อมูล...</p>}
            {error && <p style={{ color: "red" }}>❌ Error: {error}</p>}

            {!loading && data.length > 0 && (
                <div style={{ marginBottom: "30px", padding: "15px", border: "1px solid #e0e0e0", borderRadius: "8px", backgroundColor: "#f9f9f9", display: "flex", flexWrap: "wrap", gap: "15px", alignItems: "center" }}>
                    
                    {/* Process Select */}
                    <div>
                        <label style={{ marginRight: "10px", fontWeight: "bold" }}>Process:</label>
                        <select
                            value={selectedProcess}
                            onChange={(e) => {
                                setSelectedProcess(e.target.value);
                                setSelectedModels([]); // Reset เมื่อเปลี่ยน process
                                setSelectedMoNoPrefixes([]);
                            }}
                            style={{ padding: "8px", borderRadius: "5px" }}
                        >
                            {processNames.map(name => (
                                <option key={name} value={name}>{name === "All" ? "All Processes" : name}</option>
                            ))}
                        </select>
                    </div>

                    {/* 🆕 Model Multi-Filter */}
                    <div style={{ position: 'relative' }}>
                        <button onClick={() => { setIsModelFilterOpen(!isModelFilterOpen); setIsMoNoFilterOpen(false); }} style={{ padding: "8px 15px", cursor: 'pointer', borderRadius: "5px" }}>
                            Filter by Model ({selectedModels.length})
                        </button>
                        {isModelFilterOpen && (
                            <div style={{ position: 'absolute', top: '100%', left: 0, zIndex: 10, border: '1px solid #ccc', backgroundColor: 'white', padding: '10px', maxHeight: '250px', overflowY: 'auto', minWidth: '220px', boxShadow: "0 4px 8px rgba(0,0,0,0.1)" }}>
                                <label style={{ display: 'block', marginBottom: '5px', borderBottom: '1px solid #eee' }}>
                                    <input type="checkbox" checked={selectedModels.length === availableModels.length} onChange={(e) => setSelectedModels(e.target.checked ? availableModels : [])} /> (Select All Models)
                                </label>
                                {availableModels.map(model => (
                                    <div key={model}>
                                        <label style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '2px 0' }}>
                                            <input type="checkbox" checked={selectedModels.includes(model)} onChange={() => setSelectedModels(prev => prev.includes(model) ? prev.filter(m => m !== model) : [...prev, model])} /> {model}
                                        </label>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* MO_NO Prefix Multi-Filter */}
                    <div style={{ position: 'relative' }}>
                        <button onClick={() => { setIsMoNoFilterOpen(!isMoNoFilterOpen); setIsModelFilterOpen(false); }} style={{ padding: "8px 15px", cursor: 'pointer', borderRadius: "5px" }}>
                            Filter by MO_NO Prefix ({selectedMoNoPrefixes.length})
                        </button>
                        {isMoNoFilterOpen && (
                            <div style={{ position: 'absolute', top: '100%', left: 0, zIndex: 10, border: '1px solid #ccc', backgroundColor: 'white', padding: '10px', maxHeight: '250px', overflowY: 'auto', minWidth: '200px', boxShadow: "0 4px 8px rgba(0,0,0,0.1)" }}>
                                <label style={{ display: 'block', marginBottom: '5px', borderBottom: '1px solid #eee' }}>
                                    <input type="checkbox" checked={selectedMoNoPrefixes.length === moNoPrefixes.length} onChange={(e) => setSelectedMoNoPrefixes(e.target.checked ? moNoPrefixes : [])} /> (Select All)
                                </label>
                                {moNoPrefixes.map(prefix => (
                                    <div key={prefix}>
                                        <label style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '2px 0' }}>
                                            <input type="checkbox" checked={selectedMoNoPrefixes.includes(prefix)} onChange={() => setSelectedMoNoPrefixes(prev => prev.includes(prefix) ? prev.filter(p => p !== prefix) : [...prev, prefix])} /> {prefix}
                                        </label>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <span style={{ fontSize: "0.9em", color: "#666" }}>
                        Found: <strong>{filteredData.length}</strong> records
                    </span>
                </div>
            )}
            
            {!loading && !error && filteredData.length > 0 && (
                <div style={{ width: '100%', height: '500px', padding: '20px', boxShadow: '0 4px 8px rgba(0,0,0,0.1)', borderRadius: '8px', backgroundColor: 'white' }}>
                    <Bar data={chartData} options={chartOptions} />
                </div>
            )}

            {!loading && filteredData.length === 0 && (
                <div style={{ textAlign: 'center', padding: '50px', color: '#999' }}>
                    ไม่พบข้อมูลที่ตรงกับเงื่อนไขการกรอง
                </div>
            )}
        </div>
    );
}