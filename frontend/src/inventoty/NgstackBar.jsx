import React, { useEffect, useState, useMemo } from "react";
import axios from "axios";
import { Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const CHART_COLORS = [
    'rgba(255, 99, 132, 0.8)', 'rgba(54, 162, 235, 0.8)', 'rgba(255, 206, 86, 0.8)',
    'rgba(75, 192, 192, 0.8)', 'rgba(153, 102, 255, 0.8)', 'rgba(255, 159, 64, 0.8)',
    'rgba(199, 199, 199, 0.8)', 'rgba(83, 109, 254, 0.8)', 'rgba(0, 200, 83, 0.8)',
];

export default function NgBarChart() {
    const [data, setData] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    // 📅 Filter States
    const [availableDates, setAvailableDates] = useState([]);
    const [selectedDate, setSelectedDate] = useState('ALL');

    // 🏷️ Filter States (MODEL, ITEM_NAME, NG_NAME)
    const [availableNgNames, setAvailableNgNames] = useState([]);
    const [selectedNgName, setSelectedNgName] = useState('ALL');
    const [availableModels, setAvailableModels] = useState([]);
    const [selectedModel, setSelectedModel] = useState('ALL');
    const [availableItemNames, setAvailableItemNames] = useState([]);
    const [selectedItemName, setSelectedItemName] = useState('ALL');

    // 🔢 Prefix Filter States (แก้ Error: no-undef ในรูปภาพ)
    const [isMoNoFilterOpen, setIsMoNoFilterOpen] = useState(false);
    const [selectedMoNoPrefixes, setSelectedMoNoPrefixes] = useState([]);

    const fetchNgList = async () => {
        setIsLoading(true);
        try {
            const res = await axios.get("http://localhost:3005/api/nglist");
            let prsData = res.data?.Data || res.data;

            if (Array.isArray(prsData)) {
                // เรียงวันที่จากใหม่ไปเก่า
                const sortedData = prsData.sort((a, b) => b.PROD_DATE.localeCompare(a.PROD_DATE));
                setData(sortedData);

                const getUnique = (key) => [...new Set(sortedData.map(item => item[key] || 'N/A'))].sort();
                
                setAvailableDates(getUnique('PROD_DATE').reverse()); // สำหรับ Filter
                setAvailableNgNames(getUnique('NG_NAME'));
                setAvailableModels(getUnique('MODEL'));
                setAvailableItemNames(getUnique('ITEM_NAME'));
            }
        } catch (err) {
            setError("ไม่สามารถดึงข้อมูลจาก API ได้");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => { fetchNgList(); }, []);

    // 🆕 สร้างรายการ Prefix (3 ตัวแรก)
    const moNoPrefixes = useMemo(() => {
        const prefixes = new Set(data.map(item => item.MONO ? item.MONO.substring(0, 3) : null).filter(Boolean));
        return Array.from(prefixes).sort();
    }, [data]);

    // Handlers สำหรับ Multi-select
    const handleSelectAllMoNo = () => {
        setSelectedMoNoPrefixes(selectedMoNoPrefixes.length === moNoPrefixes.length ? [] : moNoPrefixes);
    };

    const handleMoNoPrefixChange = (e) => {
        const value = e.target.value;
        setSelectedMoNoPrefixes(prev => 
            prev.includes(value) ? prev.filter(p => p !== value) : [...prev, value]
        );
    };

    const chartData = useMemo(() => {
        let filtered = data;
        const NA = 'N/A';

        // 1. กรองข้อมูลตามที่เลือกจาก Dropdown
        if (selectedDate !== 'ALL') filtered = filtered.filter(i => i.PROD_DATE === selectedDate);
        if (selectedNgName !== 'ALL') filtered = filtered.filter(i => (i.NG_NAME || NA) === selectedNgName);
        if (selectedModel !== 'ALL') filtered = filtered.filter(i => (i.MODEL || NA) === selectedModel);
        if (selectedItemName !== 'ALL') filtered = filtered.filter(i => (i.ITEM_NAME || NA) === selectedItemName);

        // 2. กรองข้อมูลตาม Prefix (3 ตัวแรก)
        if (selectedMoNoPrefixes.length > 0) {
            filtered = filtered.filter(i => selectedMoNoPrefixes.includes(i.MONO ? i.MONO.substring(0, 3) : ''));
        }

        // 3. เปลี่ยนแกน X: จัดกลุ่มตาม PROD_DATE (วันที่)
        const grouped = filtered.reduce((acc, item) => {
            const dateKey = item.PROD_DATE || 'N/A';
            const ngKey = item.NG_NAME || 'N/A';
            const qty = parseInt(item.NG_QTY, 10) || 0;
            if (!acc[dateKey]) acc[dateKey] = {};
            acc[dateKey][ngKey] = (acc[dateKey][ngKey] || 0) + qty;
            return acc;
        }, {});

        // เรียงลำดับวันที่บนแกน X จากเก่าไปใหม่ (เพื่อให้กราฟดูง่าย)
        const labels = Object.keys(grouped).sort((a, b) => a.localeCompare(b));
        
        // ดึงรายการ NG_NAME ทั้งหมดที่เหลือจากการกรองเพื่อสร้าง Legend
        const uniqueNgs = Array.from(new Set(filtered.map(i => i.NG_NAME || 'N/A'))).sort();

        return {
            labels,
            datasets: uniqueNgs.map((ng, i) => ({
                label: ng,
                data: labels.map(l => grouped[l][ng] || 0),
                backgroundColor: CHART_COLORS[i % CHART_COLORS.length],
                borderColor: 'white',
                borderWidth: 1,
            }))
        };
    }, [data, selectedDate, selectedNgName, selectedModel, selectedItemName, selectedMoNoPrefixes]);

    if (isLoading) return <div style={{ padding: '20px' }}>กำลังโหลดข้อมูล...</div>;

    const selectStyle = { padding: '8px', borderRadius: '4px', border: '1px solid #ccc', cursor: 'pointer' };

    return (
        <div style={{ padding: '20px', backgroundColor: '#f8f9fa', minHeight: '100vh' }}>
            <h2 style={{ marginBottom: '20px' }}>📊 NG Analysis: Grouped by Production Date</h2>
            
            {/* Filters Row */}
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '20px', alignItems: 'center' }}>
                <select style={selectStyle} value={selectedDate} onChange={e => setSelectedDate(e.target.value)}>
                    <option value="ALL">📅 Date Filter: ALL</option>
                    {availableDates.map(d => <option key={d} value={d}>{d}</option>)}
                </select>

                <select style={selectStyle} value={selectedModel} onChange={e => setSelectedModel(e.target.value)}>
                    <option value="ALL">🚘 MODEL: ALL</option>
                    {availableModels.map(m => <option key={m} value={m}>{m}</option>)}
                </select>

                <select style={selectStyle} value={selectedItemName} onChange={e => setSelectedItemName(e.target.value)}>
                    <option value="ALL">📦 ITEM: ALL</option>
                    {availableItemNames.map(i => <option key={i} value={i}>{i}</option>)}
                </select>

                <select style={selectStyle} value={selectedNgName} onChange={e => setSelectedNgName(e.target.value)}>
                    <option value="ALL">🏷️ NG TYPE: ALL</option>
                    {availableNgNames.map(n => <option key={n} value={n}>{n}</option>)}
                </select>

                {/* Prefix Multi-select */}
                <div style={{ position: 'relative' }}>
                    <button style={selectStyle} onClick={() => setIsMoNoFilterOpen(!isMoNoFilterOpen)}>
                        🔢 MONO Prefix ({selectedMoNoPrefixes.length}) ▼
                    </button>
                    {isMoNoFilterOpen && (
                        <div style={{ position: 'absolute', zIndex: 100, background: 'white', border: '1px solid #ccc', padding: '10px', marginTop: '5px', borderRadius: '4px', boxShadow: '0 2px 10px rgba(0,0,0,0.1)', maxHeight: '250px', overflowY: 'auto', minWidth: '180px' }}>
                            <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '5px' }}>
                                <input type="checkbox" checked={selectedMoNoPrefixes.length === moNoPrefixes.length} onChange={handleSelectAllMoNo} /> Select All
                            </label>
                            {moNoPrefixes.map(p => (
                                <label key={p} style={{ display: 'block', padding: '2px 0' }}>
                                    <input type="checkbox" value={p} checked={selectedMoNoPrefixes.includes(p)} onChange={handleMoNoPrefixChange} /> {p}
                                </label>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Chart Area */}
            <div style={{ background: 'white', padding: '25px', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', height: '600px' }}>
                {chartData.labels.length > 0 ? (
                    <Bar 
                        data={chartData} 
                        options={{
                            responsive: true,
                            maintainAspectRatio: false,
                            plugins: { 
                                legend: { position: 'bottom', labels: { boxWidth: 12, padding: 15 } },
                                title: { display: true, text: 'Total NG QTY by Production Date' }
                            },
                            scales: { 
                                x: { stacked: true, title: { display: true, text: 'PROD_DATE' } }, 
                                y: { stacked: true, beginAtZero: true, title: { display: true, text: 'Quantity' } } 
                            }
                        }} 
                    />
                ) : <div style={{ textAlign: 'center', paddingTop: '150px', color: '#888' }}>ไม่พบข้อมูลที่ตรงตามเงื่อนไข</div>}
            </div>
        </div>
    );
}




// import React, { useEffect, useState, useMemo } from "react";
// import axios from "axios";
// import { Bar } from 'react-chartjs-2';
// import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';

// ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

// const CHART_COLORS = [
//     'rgba(255, 99, 132, 0.8)', 'rgba(54, 162, 235, 0.8)', 'rgba(255, 206, 86, 0.8)',
//     'rgba(75, 192, 192, 0.8)', 'rgba(153, 102, 255, 0.8)', 'rgba(255, 159, 64, 0.8)',
//     'rgba(199, 199, 199, 0.8)', 'rgba(83, 109, 254, 0.8)', 'rgba(0, 200, 83, 0.8)',
// ];

// export default function NgBarChart() {
//     const [data, setData] = useState([]);
//     const [isLoading, setIsLoading] = useState(true);
//     const [error, setError] = useState(null);

//     // 📅 Filter States
//     const [availableDates, setAvailableDates] = useState([]);
//     const [selectedDate, setSelectedDate] = useState('ALL');

//     // 🏷️ New Filter States
//     const [availableNgNames, setAvailableNgNames] = useState([]);
//     const [selectedNgName, setSelectedNgName] = useState('ALL');

//     const [availableModels, setAvailableModels] = useState([]);
//     const [selectedModel, setSelectedModel] = useState('ALL');

//     const [availableItemNames, setAvailableItemNames] = useState([]);
//     const [selectedItemName, setSelectedItemName] = useState('ALL');

//     const [availableCusNo, setAvailableCusNo] = useState([]);
//     const [selectedCusNo, setSelectedCusNo] = useState('ALL');

//     // 🆕 Prefix Filter States
//     const [isMoNoFilterOpen, setIsMoNoFilterOpen] = useState(false);
//     const [selectedMoNoPrefixes, setSelectedMoNoPrefixes] = useState([]);

//     const fetchNgList = async () => {
//         setIsLoading(true);
//         try {
//             const res = await axios.get("http://localhost:3005/api/nglist");
//             let prsData = res.data?.Data || res.data;

//             if (Array.isArray(prsData)) {
//                 const sortedData = prsData.sort((a, b) => b.PROD_DATE.localeCompare(a.PROD_DATE));
//                 setData(sortedData);

//                 const getUnique = (key) => [...new Set(sortedData.map(item => item[key] || 'N/A'))].sort();
                
//                 setAvailableDates(getUnique('PROD_DATE').reverse());
//                 setAvailableNgNames(getUnique('NG_NAME'));
//                 setAvailableModels(getUnique('MODEL'));
//                 setAvailableItemNames(getUnique('ITEM_NAME'));
//                 setAvailableCusNo(getUnique('CUS_NO'));
//             }
//         } catch (err) {
//             setError("ไม่สามารถดึงข้อมูลจาก API ได้");
//         } finally {
//             setIsLoading(false);
//         }
//     };

//     useEffect(() => { fetchNgList(); }, []);

//     // 🆕 ดึง Prefix ของ MONO (3 ตัวแรก)
//     const moNoPrefixes = useMemo(() => {
//         const prefixes = new Set(data.map(item => item.MONO ? item.MONO.substring(0, 3) : null).filter(Boolean));
//         return Array.from(prefixes).sort();
//     }, [data]);

//     const handleSelectAllMoNo = () => {
//         setSelectedMoNoPrefixes(selectedMoNoPrefixes.length === moNoPrefixes.length ? [] : moNoPrefixes);
//     };

//     const chartData = useMemo(() => {
//         let filtered = data;
//         const NA = 'N/A';

//         if (selectedDate !== 'ALL') filtered = filtered.filter(i => i.PROD_DATE === selectedDate);
//         if (selectedNgName !== 'ALL') filtered = filtered.filter(i => (i.NG_NAME || NA) === selectedNgName);
//         if (selectedModel !== 'ALL') filtered = filtered.filter(i => (i.MODEL || NA) === selectedModel);
//         if (selectedItemName !== 'ALL') filtered = filtered.filter(i => (i.ITEM_NAME || NA) === selectedItemName);
//         if (selectedCusNo !== 'ALL') filtered = filtered.filter(i => (i.CUS_NO || NA) === selectedCusNo);

//         if (selectedMoNoPrefixes.length > 0) {
//             filtered = filtered.filter(i => selectedMoNoPrefixes.includes(i.MONO ? i.MONO.substring(0, 3) : ''));
//         }

//         const grouped = filtered.reduce((acc, item) => {
//             const modelKey = item.MODEL || 'N/A';
//             const ngKey = item.NG_NAME || 'N/A';
//             const qty = parseInt(item.NG_QTY, 10) || 0;
//             if (!acc[modelKey]) acc[modelKey] = {};
//             acc[modelKey][ngKey] = (acc[modelKey][ngKey] || 0) + qty;
//             return acc;
//         }, {});

//         const labels = Object.keys(grouped);
//         const uniqueNgs = Array.from(new Set(filtered.map(i => i.NG_NAME || 'N/A'))).sort();

//         return {
//             labels,
//             datasets: uniqueNgs.map((ng, i) => ({
//                 label: ng,
//                 data: labels.map(l => grouped[l][ng] || 0),
//                 backgroundColor: CHART_COLORS[i % CHART_COLORS.length],
//             }))
//         };
//     }, [data, selectedDate, selectedNgName, selectedModel, selectedItemName, selectedCusNo, selectedMoNoPrefixes]);

//     if (isLoading) return <div>Loading...</div>;

//     const selectStyle = { padding: '6px', borderRadius: '4px', border: '1px solid #ccc' };

//     return (
//         <div style={{ padding: '20px', backgroundColor: '#f4f7f6' }}>
//             <h2 style={{ marginBottom: '20px' }}>📊 Dashboard: NG Quantity Analysis</h2>
            
//             <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '20px', alignItems: 'center' }}>
//                 {/* Standard Filters */}
//                 <select style={selectStyle} value={selectedDate} onChange={e => setSelectedDate(e.target.value)}>
//                     <option value="ALL">📅 Date: ALL</option>
//                     {availableDates.map(d => <option key={d} value={d}>{d}</option>)}
//                 </select>

//                 <select style={selectStyle} value={selectedModel} onChange={e => setSelectedModel(e.target.value)}>
//                     <option value="ALL">🚘 MODEL: ALL</option>
//                     {availableModels.map(m => <option key={m} value={m}>{m}</option>)}
//                 </select>

//                 <select style={selectStyle} value={selectedItemName} onChange={e => setSelectedItemName(e.target.value)}>
//                     <option value="ALL">📦 ITEM_NAME: ALL</option>
//                     {availableItemNames.map(i => <option key={i} value={i}>{i}</option>)}
//                 </select>

//                 <select style={selectStyle} value={selectedNgName} onChange={e => setSelectedNgName(e.target.value)}>
//                     <option value="ALL">🏷️ NG_NAME: ALL</option>
//                     {availableNgNames.map(n => <option key={n} value={n}>{n}</option>)}
//                 </select>

//                 {/* Multi-select Prefix */}
//                 <div style={{ position: 'relative' }}>
//                     <button style={selectStyle} onClick={() => setIsMoNoFilterOpen(!isMoNoFilterOpen)}>
//                         🔢 MONO Prefix ({selectedMoNoPrefixes.length}) ▼
//                     </button>
//                     {isMoNoFilterOpen && (
//                         <div style={{ position: 'absolute', zIndex: 100, background: 'white', border: '1px solid #ccc', padding: '10px', marginTop: '5px', borderRadius: '4px', boxShadow: '0 2px 10px rgba(0,0,0,0.1)', maxHeight: '200px', overflowY: 'auto' }}>
//                             <label style={{ display: 'block', fontWeight: 'bold' }}>
//                                 <input type="checkbox" checked={selectedMoNoPrefixes.length === moNoPrefixes.length} onChange={handleSelectAllMoNo} /> Select All
//                             </label>
//                             {moNoPrefixes.map(p => (
//                                 <label key={p} style={{ display: 'block' }}>
//                                     <input type="checkbox" checked={selectedMoNoPrefixes.includes(p)} 
//                                         onChange={() => setSelectedMoNoPrefixes(prev => prev.includes(p) ? prev.filter(x => x !== p) : [...prev, p])} 
//                                     /> {p}
//                                 </label>
//                             ))}
//                         </div>
//                     )}
//                 </div>
//             </div>

//             <div style={{ background: 'white', padding: '20px', borderRadius: '10px', height: '500px' }}>
//                 {chartData.labels.length > 0 ? (
//                     <Bar 
//                         data={chartData} 
//                         options={{
//                             responsive: true,
//                             maintainAspectRatio: false,
//                             plugins: { legend: { position: 'bottom' } },
//                             scales: { x: { stacked: true }, y: { stacked: true, title: { display: true, text: 'QTY' } } }
//                         }} 
//                     />
//                 ) : <div style={{ textAlign: 'center', marginTop: '100px' }}>No Data Found</div>}
//             </div>
//         </div>
//     );
// }