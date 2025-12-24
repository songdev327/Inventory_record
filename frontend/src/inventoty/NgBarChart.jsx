import React, { useEffect, useState, useMemo } from "react";
import axios from "axios";
import { Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';

// 💡 1. ลงทะเบียนส่วนประกอบของ Chart.js ที่จำเป็น
ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend
);

export default function NgBarChart() { 
    // 💾 สถานะสำหรับข้อมูลหลักและการโหลด
    const [data, setData] = useState([]); // ข้อมูลดิบที่ดึงมาจาก API
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    
    // 📅 สถานะสำหรับ Filter
    const [availableDates, setAvailableDates] = useState([]); // รายการวันที่ PROD_DATE ที่ไม่ซ้ำกัน
    const [selectedDate, setSelectedDate] = useState('ALL'); // วันที่ที่ถูกเลือก ('ALL' คือทั้งหมด)

    // 💡 ฟังก์ชันสำหรับการเรียก API
    const fetchNgList = async () => {
        setIsLoading(true);
        setError(null);
        try {
            // 🛑 แก้ไข URL: เพิ่ม /api นำหน้า เพื่อให้ตรงกับ Route ใน server.js
            const res = await axios.get("http://localhost:3005/api/nglist"); 

            let prsData = res.data;

            // การตรวจสอบและดึงข้อมูลที่ยืดหยุ่นขึ้น
            if (res.data && typeof res.data === 'object' && 'Data' in res.data && Array.isArray(res.data.Data)) {
                prsData = res.data.Data; 
            } 
            
            if (Array.isArray(prsData)) {
                // ✅ Sort ข้อมูลด้วย PROD_DATE จากมากไปน้อย (ล่าสุดอยู่บน)
                const sortedData = prsData.sort((a, b) => {
                    // ใช้ localeCompare ในการเปรียบเทียบ string วันที่
                    return b.PROD_DATE.localeCompare(a.PROD_DATE); 
                });

                setData(sortedData);
                console.log(`✅ Data Set and Sorted successfully. Total items: ${sortedData.length}`);

                // ดึงรายการวันที่ที่ไม่ซ้ำกันสำหรับ Filter
                const dates = [...new Set(sortedData.map(item => item.PROD_DATE))].sort((a, b) => b.localeCompare(a));
                setAvailableDates(dates);

            } else {
                console.warn("⚠️ Warning: Data received is not a valid Array.", prsData);
                setData([]);
            }

        } catch (err) {
            console.error("❌ Error fetching Nglist list:", err.message);
            setError("ไม่สามารถดึงข้อมูลจาก API ได้ กรุณาตรวจสอบ Server และ Network.");
            setData([]); 
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchNgList();
    }, []);

    // 💡 2. การประมวลผลข้อมูลสำหรับกราฟ (Filtering, Grouping, และ Summing)
    // ใช้ useMemo เพื่อป้องกันการประมวลผลซ้ำที่ไม่จำเป็น
    const chartData = useMemo(() => {
        // 1. Filter ข้อมูลตามวันที่ที่เลือก
        const filteredData = selectedDate === 'ALL'
            ? data
            : data.filter(item => item.PROD_DATE === selectedDate);
        
        // 2. Grouping และ Summing
        const groupedData = filteredData.reduce((acc, item) => {
            const MODEL = item.MODEL || 'N/A'; // ใช้ 'N/A' ถ้า MODEL เป็น null/undefined
            const ngQty = parseInt(item.NG_QTY, 10) || 0; // แปลงเป็นตัวเลขและใช้ 0 ถ้าไม่ใช่ตัวเลข

            if (acc[MODEL]) {
                acc[MODEL] += ngQty;
            } else {
                acc[MODEL] = ngQty;
            }
            return acc;
        }, {});

        // 3. แปลง Object ที่ Grouped แล้วให้เป็นรูปแบบที่ Chart.js ต้องการ
        const labels = Object.keys(groupedData);
        const ngQuantities = Object.values(groupedData);
        
        return {
            labels: labels,
            datasets: [
                {
                    label: `จำนวน NG รวม (${selectedDate === 'ALL' ? 'ทุกวัน' : selectedDate})`,
                    data: ngQuantities,
                    backgroundColor: 'rgba(75, 192, 192, 0.6)', // สีเขียวน้ำทะเล
                    borderColor: 'rgba(75, 192, 192, 1)',
                    borderWidth: 1,
                },
            ],
        };
    }, [data, selectedDate]); // จะคำนวณใหม่เมื่อ 'data' หรือ 'selectedDate' เปลี่ยนแปลง

    // 💡 3. ตัวเลือกการแสดงผลกราฟ
    const options = {
        responsive: true,
        plugins: {
            legend: {
                position: 'top',
            },
            title: {
                display: true,
                text: `จำนวน NG รวม แยกตาม Model (MODEL) - วันที่: ${selectedDate}`,
            },
        },
        scales: {
            x: {
                title: {
                    display: true,
                    text: 'Model (MODEL)',
                },
            },
            y: {
                title: {
                    display: true,
                    text: 'จำนวน NG รวม (NG_QTY)',
                },
                beginAtZero: true, // เริ่มแกน Y ที่ 0
            },
        },
    };

    // 💡 4. การแสดงผล (Render)
    if (isLoading) {
        return <div>กำลังโหลดข้อมูล...</div>;
    }

    if (error) {
        return <div style={{ color: 'red', padding: '20px', border: '1px solid red' }}>
            <p>❌ Error: {error}</p>
            <p>โปรดตรวจสอบการเชื่อมต่อ API ที่ `http://localhost:3005/api/nglist`</p>
        </div>;
    }

    // 🎨 Style สำหรับ Dropdown และ Container
    const headerStyle = {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '20px',
        padding: '10px 0',
        borderBottom: '2px solid #eee'
    };

    const selectStyle = {
        padding: '8px 15px',
        borderRadius: '5px',
        border: '1px solid #ccc',
        fontSize: '16px',
        cursor: 'pointer'
    };

    return (
        <div style={{ padding: '20px', backgroundColor: '#f9f9f9', borderRadius: '8px', boxShadow: '0 4px 8px rgba(0,0,0,0.1)' }}>
            <div style={headerStyle}>
                <h2>📊 Nglist Bar Chart: NG QTY by Model</h2>
                <div>
                    <label htmlFor="date-filter" style={{ marginRight: '10px', fontWeight: 'bold' }}>
                        📅 Filter PROD_DATE:
                    </label>
                    <select
                        id="date-filter"
                        style={selectStyle}
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        disabled={availableDates.length === 0}
                    >
                        <option value="ALL">-- แสดงทั้งหมด --</option>
                        {availableDates.map(date => (
                            <option key={date} value={date}>{date}</option>
                        ))}
                    </select>
                </div>
            </div>

            <div style={{ width: '100%', maxWidth: '1000px', margin: '0 auto', backgroundColor: '#fff', padding: '20px', borderRadius: '8px' }}>
                {data.length === 0 && !isLoading ? (
                    <div style={{ textAlign: 'center', padding: '50px', color: '#555' }}>
                        ❌ ไม่พบข้อมูล Nglist ที่ตรงกับเงื่อนไข
                    </div>
                ) : (
                    <Bar options={options} data={chartData} />
                )}
            </div>
            
            <p style={{ marginTop: '20px', textAlign: 'center', color: '#777' }}>
                * กราฟแสดงผลรวมของ NG_QTY (แกน Y) โดยแยกตาม Model (MODEL) (แกน X)
            </p>
        </div>
    );
}

//Raw Basic Chart
// import React, { useEffect, useState, useMemo } from "react";
// import axios from "axios";
// import { Bar } from 'react-chartjs-2';
// import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';

// // 💡 1. ลงทะเบียนส่วนประกอบของ Chart.js ที่จำเป็น
// ChartJS.register(
//     CategoryScale,
//     LinearScale,
//     BarElement,
//     Title,
//     Tooltip,
//     Legend
// );

// // 🚨 แก้ไขชื่อฟังก์ชันตามหลักการตั้งชื่อ Component ของ React (PascalCase)
// export default function NgBarChart() { 
//     const [data, setData] = useState([]);
//     const [isLoading, setIsLoading] = useState(true);
//     const [error, setError] = useState(null);

//     // 💡 ฟังก์ชันสำหรับการเรียก API
//     const fetchNgList = async () => {
//         setIsLoading(true);
//         setError(null);
//         try {
//             // 🛑 แก้ไข URL: เพิ่ม /api นำหน้า เพื่อให้ตรงกับ Route ใน server.js
//             const res = await axios.get("http://localhost:3005/api/nglist"); 

//             let prsData = res.data;

//             // การตรวจสอบและดึงข้อมูลที่ยืดหยุ่นขึ้น
//             if (res.data && typeof res.data === 'object' && 'Data' in res.data && Array.isArray(res.data.Data)) {
//                 prsData = res.data.Data; 
//             } 
            
//             if (Array.isArray(prsData)) {
//                 setData(prsData);
//                 console.log(`✅ Data Set successfully. Total items: ${prsData.length}`);
//             } else {
//                 console.warn("⚠️ Warning: Data received is not a valid Array.", prsData);
//                 setData([]);
//             }

//         } catch (err) {
//             console.error("❌ Error fetching prslist list:", err.message);
//             setError("ไม่สามารถดึงข้อมูลจาก API ได้ กรุณาตรวจสอบ Server และ Network.");
//             setData([]); 
//         } finally {
//             setIsLoading(false);
//         }
//     };

//     useEffect(() => {
//         fetchNgList();
//     }, []);

//     // 💡 2. การประมวลผลข้อมูลสำหรับกราฟ (Grouping และ Summing)
//     // ใช้ useMemo เพื่อป้องกันการประมวลผลซ้ำที่ไม่จำเป็น
//     const chartData = useMemo(() => {
//         // Map เพื่อเก็บผลรวมของ NG_QTY แยกตาม MONO
//         const groupedData = data.reduce((acc, item) => {
//             const MODEL = item.MODEL || 'N/A'; // ใช้ 'N/A' ถ้า MONO เป็น null/undefined
//             //const mono = item.MONO || 'N/A'; // ใช้ 'N/A' ถ้า MONO เป็น null/undefined
//             const ngQty = parseInt(item.NG_QTY, 10) || 0; // แปลงเป็นตัวเลขและใช้ 0 ถ้าไม่ใช่ตัวเลข

//             if (acc[MODEL]) {
//                 acc[MODEL] += ngQty;
//             } else {
//                 acc[MODEL] = ngQty;
//             }
//             return acc;
//         }, {});

//         // แปลง Object ที่ Grouped แล้วให้เป็นรูปแบบที่ Chart.js ต้องการ
//         const labels = Object.keys(groupedData);
//         const ngQuantities = Object.values(groupedData);
        
//         return {
//             labels: labels,
//             datasets: [
//                 {
//                     label: 'จำนวน NG รวม (NG_QTY)',
//                     data: ngQuantities,
//                     backgroundColor: 'rgba(255, 99, 132, 0.5)', // สีแดงอ่อน
//                     borderColor: 'rgba(255, 99, 132, 1)',
//                     borderWidth: 1,
//                 },
//             ],
//         };
//     }, [data]); // จะคำนวณใหม่เมื่อ 'data' เปลี่ยนแปลงเท่านั้น

//     // 💡 3. ตัวเลือกการแสดงผลกราฟ
//     const options = {
//         responsive: true,
//         plugins: {
//             legend: {
//                 position: 'top',
//             },
//             title: {
//                 display: true,
//                 text: 'จำนวน NG รวม แยกตาม Model (MODEL)',
//             },
//         },
//         scales: {
//             x: {
//                 title: {
//                     display: true,
//                     text: 'Model (MODEL)',
//                 },
//             },
//             y: {
//                 title: {
//                     display: true,
//                     text: 'จำนวน NG รวม (NG_QTY)',
//                 },
//                 beginAtZero: true, // เริ่มแกน Y ที่ 0
//             },
//         },
//     };

//     // 💡 4. การแสดงผล (Render)
//     if (isLoading) {
//         return <div>กำลังโหลดข้อมูล...</div>;
//     }

//     if (error) {
//         return <div style={{ color: 'red' }}>❌ Error: {error}</div>;
//     }

//     if (data.length === 0 && !isLoading) {
//         return <div>❌ ไม่พบข้อมูล Nglist ในระบบ</div>;
//     }

//     return (
//         <div>
//             <h2>Nglist Bar Chart: NG QTY by Model</h2>
//             <div style={{ width: '80%', margin: '0 auto' }}>
//                 {/*  */}
//                 <Bar options={options} data={chartData} />
//             </div>
            
//             <p style={{ marginTop: '20px', textAlign: 'center' }}>
//                 * กราฟแสดงผลรวมของ NG_QTY (แกน Y) โดยแยกตาม Model (MONO) (แกน X)
//             </p>
//         </div>
//     );
// }