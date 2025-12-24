import React, { useEffect, useState, useMemo } from "react";
import axios from "axios";
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend, LineController, BarController } from 'chart.js';
import { Chart } from 'react-chartjs-2';

// Register components สำหรับ Mixed Chart
ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, LineController, BarController, Title, Tooltip, Legend);

const CHART_COLORS = [
    'rgba(255, 99, 132, 0.8)', 'rgba(54, 162, 235, 0.8)', 'rgba(255, 206, 86, 0.8)',
    'rgba(75, 192, 192, 0.8)', 'rgba(153, 102, 255, 0.8)', 'rgba(255, 159, 64, 0.8)',
];

export default function NgBarChart() {
    const [data, setData] = useState([]);
    const [prsData, setPrsData] = useState([]); // เก็บข้อมูลจาก prslist
    const [isLoading, setIsLoading] = useState(true);

    // Filter States
    const [availableDates, setAvailableDates] = useState([]);
    const [selectedDate, setSelectedDate] = useState('ALL');
    const [availableNgNames, setAvailableNgNames] = useState([]);
    const [selectedNgName, setSelectedNgName] = useState('ALL');
    const [availableModels, setAvailableModels] = useState([]);
    const [selectedModel, setSelectedModel] = useState('ALL');
    const [availableItemNames, setAvailableItemNames] = useState([]);
    const [selectedItemName, setSelectedItemName] = useState('ALL');
    const [isMoNoFilterOpen, setIsMoNoFilterOpen] = useState(false);
    const [selectedMoNoPrefixes, setSelectedMoNoPrefixes] = useState([]);

    const fetchData = async () => {
        setIsLoading(true);
        try {
            // ดึงข้อมูลพร้อมกันทั้ง 2 API
            const [ngRes, prsRes] = await Promise.all([
                axios.get("http://localhost:3005/api/nglist"),
                axios.get("http://localhost:3005/api/prslist")
            ]);

            const ngListData = ngRes.data?.Data || ngRes.data;
            const prsListData = prsRes.data?.Data || prsRes.data;

            if (Array.isArray(ngListData)) {
                const sortedData = ngListData.sort((a, b) => b.PROD_DATE.localeCompare(a.PROD_DATE));
                setData(sortedData);
                setPrsData(prsListData);

                const getUnique = (key) => [...new Set(sortedData.map(item => item[key] || 'N/A'))].sort();
                setAvailableDates(getUnique('PROD_DATE').reverse());
                setAvailableNgNames(getUnique('NG_NAME'));
                setAvailableModels(getUnique('MODEL'));
                setAvailableItemNames(getUnique('ITEM_NAME'));
            }
        } catch (err) {
            console.error("Error fetching data:", err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => { fetchData(); }, []);

    const moNoPrefixes = useMemo(() => {
        const prefixes = new Set(data.map(item => item.MONO ? item.MONO.substring(0, 3) : null).filter(Boolean));
        return Array.from(prefixes).sort();
    }, [data]);

    const chartData = useMemo(() => {
        let filteredNg = data;
        const NA = 'N/A';

        // 1. Filter NG Data
        if (selectedDate !== 'ALL') filteredNg = filteredNg.filter(i => i.PROD_DATE === selectedDate);
        if (selectedNgName !== 'ALL') filteredNg = filteredNg.filter(i => (i.NG_NAME || NA) === selectedNgName);
        if (selectedModel !== 'ALL') filteredNg = filteredNg.filter(i => (i.MODEL || NA) === selectedModel);
        if (selectedItemName !== 'ALL') filteredNg = filteredNg.filter(i => (i.ITEM_NAME || NA) === selectedItemName);
        if (selectedMoNoPrefixes.length > 0) {
            filteredNg = filteredNg.filter(i => selectedMoNoPrefixes.includes(i.MONO ? i.MONO.substring(0, 3) : ''));
        }

        // 2. Group NG QTY by Date
        const grouped = filteredNg.reduce((acc, item) => {
            const dateKey = item.PROD_DATE || 'N/A';
            const ngKey = item.NG_NAME || 'N/A';
            const qty = parseInt(item.NG_QTY, 10) || 0;
            if (!acc[dateKey]) acc[dateKey] = { ngs: {}, totalOk: 0 };
            acc[dateKey].ngs[ngKey] = (acc[dateKey].ngs[ngKey] || 0) + qty;
            return acc;
        }, {});

        const labels = Object.keys(grouped).sort((a, b) => a.localeCompare(b));

        // 3. Map OK_QTY from prsData using labels (dates)
        // เงื่อนไข: MONO == MO_NO && PROD_DATE == PRODUCTION_DATE
        const okQtyLineData = labels.map(date => {
            // กรอง prsData ให้ตรงกับเงื่อนไขเดียวกับ NG Data ที่ถูก Filter
            let filteredPrs = prsData.filter(p => p.PRODUCTION_DATE === date);
            
            // กรองตาม Prefix ถ้ามีการเลือก
            if (selectedMoNoPrefixes.length > 0) {
                filteredPrs = filteredPrs.filter(p => selectedMoNoPrefixes.includes(p.MO_NO ? p.MO_NO.substring(0, 3) : ''));
            }
            
            // รวมผลรวม OK_QTY ของวันที่นั้นๆ
            return filteredPrs.reduce((sum, curr) => sum + (parseInt(curr.OK_QTY, 10) || 0), 0);
        });

        const uniqueNgs = Array.from(new Set(filteredNg.map(i => i.NG_NAME || 'N/A'))).sort();

        return {
            labels,
            datasets: [
                // Line Dataset (OK_QTY) - อยู่แกนซ้าย
                {
                    type: 'line',
                    label: 'Total OK QTY',
                    data: okQtyLineData,
                    borderColor: '#2ecc71',
                    backgroundColor: '#2ecc71',
                    borderWidth: 3,
                    fill: false,
                    tension: 0.3,
                    yAxisID: 'yLeft', // ผูกกับแกนซ้าย
                    order: 0 // ให้เส้นอยู่ข้างหน้าแท่ง
                },
                // Bar Datasets (NG_NAME)
                ...uniqueNgs.map((ng, i) => ({
                    type: 'bar',
                    label: ng,
                    data: labels.map(l => grouped[l].ngs[ng] || 0),
                    backgroundColor: CHART_COLORS[i % CHART_COLORS.length],
                    yAxisID: 'yRight', // ผูกกับแกนขวา
                    order: 1
                }))
            ]
        };
    }, [data, prsData, selectedDate, selectedNgName, selectedModel, selectedItemName, selectedMoNoPrefixes]);

    if (isLoading) return <div style={{ padding: '20px' }}>กำลังโหลดข้อมูลจากระบบ...</div>;

    const selectStyle = { padding: '8px', borderRadius: '4px', border: '1px solid #ccc', cursor: 'pointer' };

    return (
        <div style={{ padding: '20px', backgroundColor: '#f8f9fa', minHeight: '100vh' }}>
            <h2 style={{ marginBottom: '20px' }}>📊 NG & Production OK Quantity Analysis</h2>
            
            {/* Filters Row (เหมือนเดิม) */}
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '20px', alignItems: 'center' }}>
                <select style={selectStyle} value={selectedDate} onChange={e => setSelectedDate(e.target.value)}>
                    <option value="ALL">📅 Date: ALL</option>
                    {availableDates.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
                <select style={selectStyle} value={selectedModel} onChange={e => setSelectedModel(e.target.value)}>
                    <option value="ALL">🚘 MODEL: ALL</option>
                    {availableModels.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
                {/* ... (ตัวกรองอื่นๆ เหมือนเดิม) */}
            </div>

            <div style={{ background: 'white', padding: '25px', borderRadius: '12px', height: '600px' }}>
                <Chart 
                    type="bar" 
                    data={chartData} 
                    options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            legend: { position: 'bottom' },
                            title: { display: true, text: 'OK Quantity (Line) vs NG Quantity (Bar)' }
                        },
                        scales: {
                            x: { stacked: true },
                            yLeft: { // แกนซ้ายสำหรับ OK_QTY
                                type: 'linear',
                                position: 'left',
                                title: { display: true, text: 'OK Quantity (Units)', color: '#27ae60' },
                                grid: { drawOnChartArea: false }
                            },
                            yRight: { // แกนขวาสำหรับ NG_QTY
                                type: 'linear',
                                position: 'right',
                                stacked: true,
                                title: { display: true, text: 'NG Quantity (Units)', color: '#e74c3c' },
                                beginAtZero: true
                            }
                        }
                    }} 
                />
            </div>
        </div>
    );
}