import React, { useEffect, useState, useMemo } from "react";
import axios from "axios";

export default function PrsList() {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    
    // 🌟 STATE สำหรับ Filter PROCESS_NAME 🌟
    const [selectedProcess, setSelectedProcess] = useState("All");

    // 🌟 STATE ใหม่สำหรับ Filter MO_NO Checkbox 🌟
    const [selectedMoNoPrefixes, setSelectedMoNoPrefixes] = useState([]); // เก็บ Array ของ Prefix ที่ถูกเลือก
    const [isMoNoFilterOpen, setIsMoNoFilterOpen] = useState(false); // ควบคุมการเปิด/ปิด Dropdown Checkbox

    // 💡 ฟังก์ชันสำหรับการเรียก API (ไม่เปลี่ยนแปลง)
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
                    OK_QTY: parseInt(item.OK_QTY, 10) || 0
                }));
                
                setData(cleanData);
            } else {
                setData([]);
                setError("Data format error: Response is not a valid list.");
            }

        } catch (err) {
            console.error("❌ Error fetching prslist list:", err.message);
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

    // 1. 🌟 ดึงรายการ PROCESS_NAME ที่ไม่ซ้ำกัน (สำหรับ Dropdown เดิม) 🌟
    const processNames = useMemo(() => {
        const names = new Set(data.map(item => item.PROCESS_NAME).filter(Boolean));
        return ["All", ...Array.from(names).sort()];
    }, [data]);

    // 2. 🆕 ดึงรายการ 3 ตัวแรกของ MO_NO ที่ไม่ซ้ำกัน (สำหรับ Checkbox Filter ใหม่) 🆕
    const moNoPrefixes = useMemo(() => {
        const prefixes = new Set(
            data
                .map(item => item.MO_NO ? item.MO_NO.substring(0, 3).toUpperCase() : null)
                .filter(Boolean)
        );
        return Array.from(prefixes).sort();
    }, [data]);

    // 3. 🌟 การกรองข้อมูลตาม Filter ทั้งหมด 🌟
    const filteredData = useMemo(() => {
        let currentData = data;

        // 3.1. Apply PROCESS_NAME filter
        if (selectedProcess !== "All") {
            currentData = currentData.filter(item => item.PROCESS_NAME === selectedProcess);
        }

        // 3.2. Apply MO_NO Prefix filter
        if (selectedMoNoPrefixes.length > 0) {
            currentData = currentData.filter(item => {
                // ดึง 3 ตัวแรกของ MO_NO ของแต่ละรายการ
                const prefix = item.MO_NO ? item.MO_NO.substring(0, 3).toUpperCase() : '';
                // ตรวจสอบว่า prefix นี้อยู่ในรายการที่ถูกเลือกหรือไม่
                return selectedMoNoPrefixes.includes(prefix);
            });
        }

        return currentData;
    }, [data, selectedProcess, selectedMoNoPrefixes]); // คำนวณใหม่เมื่อ State ใดๆ เปลี่ยน

    // 💡 ฟังก์ชันจัดการการเปลี่ยนแปลงของ Dropdown (PROCESS_NAME)
    const handleProcessChange = (event) => {
        setSelectedProcess(event.target.value);
    };

    // 💡 ฟังก์ชันจัดการการเปลี่ยนแปลงของ Checkbox (MO_NO Prefix)
    const handleMoNoPrefixChange = (event) => {
        const prefix = event.target.value;
        const checked = event.target.checked;

        setSelectedMoNoPrefixes(prev => {
            if (checked) {
                // เพิ่ม prefix เข้าไป
                return [...prev, prefix];
            } else {
                // ลบ prefix ออก
                return prev.filter(p => p !== prefix);
            }
        });
    };

    // 💡 ฟังก์ชันจัดการการเลือกทั้งหมด (Select All)
    const handleSelectAllMoNo = (event) => {
        if (event.target.checked) {
            setSelectedMoNoPrefixes(moNoPrefixes);
        } else {
            setSelectedMoNoPrefixes([]);
        }
    };
    
    // ------------------------------------------------------------------
    // โค้ดส่วนการแสดงผล
    // ------------------------------------------------------------------

    return (
        <div>
            <h2>📝 Prslist Data</h2>

            {loading && <p>กำลังโหลดข้อมูล...</p>}
            {error && <p style={{ color: "red" }}>❌ Error: {error}</p>}

            {!loading && data.length > 0 && (
                <div style={{ marginBottom: "20px", padding: "10px", border: "1px solid #ccc", display: "flex", gap: "20px" }}>
                    
                    {/* Filter by Process Name (เดิม) */}
                    <div>
                        <label htmlFor="process-filter" style={{ marginRight: "10px", fontWeight: "bold" }}>
                            Filter by Process Name:
                        </label>
                        <select
                            id="process-filter"
                            value={selectedProcess}
                            onChange={handleProcessChange}
                            style={{ padding: "8px", borderRadius: "4px", minWidth: "200px" }}
                        >
                            {processNames.map(name => (
                                <option key={name} value={name}>
                                    {name}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* 🆕 Filter by MO_NO Prefix (ใหม่) 🆕 */}
                    <div style={{ position: 'relative' }}>
                        <button
                            onClick={() => setIsMoNoFilterOpen(!isMoNoFilterOpen)}
                            style={{ padding: "8px 15px", borderRadius: "4px", backgroundColor: '#e9e9e9', border: '1px solid #ccc', cursor: 'pointer' }}
                        >
                            Filter by MO_NO Prefix ({selectedMoNoPrefixes.length} selected)
                        </button>
                        
                        {isMoNoFilterOpen && (
                            <div style={{
                                position: 'absolute', 
                                top: '100%', 
                                left: 0, 
                                zIndex: 10, 
                                border: '1px solid #ccc', 
                                backgroundColor: 'white', 
                                padding: '10px', 
                                marginTop: '5px',
                                maxHeight: '200px',
                                overflowY: 'auto',
                                minWidth: '200px'
                            }}>
                                <div style={{ borderBottom: '1px solid #eee', paddingBottom: '5px', marginBottom: '5px' }}>
                                    <label>
                                        <input
                                            type="checkbox"
                                            checked={selectedMoNoPrefixes.length === moNoPrefixes.length}
                                            onChange={handleSelectAllMoNo}
                                        />
                                        (Select All)
                                    </label>
                                </div>
                                {moNoPrefixes.map(prefix => (
                                    <div key={prefix}>
                                        <label>
                                            <input
                                                type="checkbox"
                                                value={prefix}
                                                checked={selectedMoNoPrefixes.includes(prefix)}
                                                onChange={handleMoNoPrefixChange}
                                            />
                                            {prefix}
                                        </label>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                    {/* End MO_NO Filter */}

                    <span style={{ marginLeft: "15px", alignSelf: 'center' }}>
                        (Showing **{filteredData.length}** of {data.length} records)
                    </span>
                </div>
            )}
            
            {/* ----------------------------------------------------------- */}
            {/* ส่วนแสดงตาราง - ใช้ filteredData แทน data */}
            {/* ----------------------------------------------------------- */}
            <table border="1" cellPadding="6" style={{ width: "100%", marginTop: "20px" }}>
                <thead>
                    <tr>
                        <th>ITEM_NO</th>
                        <th>OK_QTY</th>
                        <th>ITEM_SPEC</th>
                        <th>ITEM_NAME</th>
                        <th>MODEL</th>
                        <th>MO_NO</th>
                        <th>TYPE</th>
                        <th><span style={{ color: 'blue' }}>PROCESS_NAME</span></th>
                        <th>PRODUCTION_DATE</th>
                    </tr>
                </thead>

                <tbody>
                    {filteredData.length > 0 ? (
                        filteredData.map((item, idx) => (
                            <tr key={idx}>
                                <td>{item.ITEM_NO}</td>
                                <td>{item.OK_QTY}</td>
                                <td>{item.ITEM_SPEC}</td>
                                <td>{item.ITEM_NAME}</td>
                                <td>{item.MODEL}</td>
                                <td>{item.MO_NO}</td>
                                <td>{item.TYPE}</td>
                                <td>**{item.PROCESS_NAME}**</td>
                                <td>{item.PRODUCTION_DATE}</td>
                            </tr>
                        ))
                    ) : (
                        <tr><td colSpan="9">
                            {loading ? "กำลังโหลด..." : "❌ ไม่พบข้อมูลสำหรับ Filter ที่เลือก"}
                        </td></tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}



// import React, { useEffect, useState, useMemo } from "react";
// import axios from "axios";

// export default function PrsList() {
//     const [data, setData] = useState([]);
//     const [loading, setLoading] = useState(true);
//     const [error, setError] = useState(null);
    
//     // 🌟 1. STATE สำหรับ Filter Process Name (เดิม) 🌟
//     const [selectedProcess, setSelectedProcess] = useState("All");

//     // 🌟 2. STATE ใหม่สำหรับ Filter MO_NO Prefix 🌟
//     const [selectedMoNoPrefix, setSelectedMoNoPrefix] = useState("All");

//     // 💡 ฟังก์ชันสำหรับการเรียก API (ไม่เปลี่ยนแปลง)
//     const fetchPrslist = async () => {
//         setLoading(true);
//         setError(null);
//         try {
//             const res = await axios.get("http://localhost:3005/api/prslist");
//             let prsData = res.data;

//             if (res.data && typeof res.data === 'object' && 'Data' in res.data && Array.isArray(res.data.Data)) {
//                 prsData = res.data.Data;
//             }

//             if (Array.isArray(prsData)) {
//                 const cleanData = prsData.map(item => ({
//                     ...item,
//                     OK_QTY: parseInt(item.OK_QTY, 10) || 0
//                 }));
                
//                 setData(cleanData);
//             } else {
//                 setData([]);
//                 setError("Data format error: Response is not a valid list.");
//             }

//         } catch (err) {
//             console.error("❌ Error fetching prslist list:", err.message);
//             const errorMessage = err.response ? 
//                 `API Error (${err.response.status}): ${err.response.data}` : 
//                 `Network Error: ${err.message}`;
//             setError(errorMessage);
//             setData([]);
//         } finally {
//             setLoading(false);
//         }
//     };

//     useEffect(() => {
//         fetchPrslist();
//     }, []);

//     // 3. 🌟 ดึงรายการ PROCESS_NAME ที่ไม่ซ้ำกัน (เดิม) 🌟
//     const processNames = useMemo(() => {
//         const names = new Set(data.map(item => item.PROCESS_NAME).filter(Boolean));
//         return ["All", ...Array.from(names).sort()];
//     }, [data]);

//     // 4. 🌟 ดึงรายการ MO_NO Prefix 3 ตัวแรกที่ไม่ซ้ำกัน (ใหม่) 🌟
//     const moNoPrefixes = useMemo(() => {
//         // ใช้ Set เพื่อเก็บค่า 3 ตัวแรกของ MO_NO ที่ไม่ซ้ำกัน
//         const prefixes = new Set(
//             data.map(item => item.MO_NO ? item.MO_NO.substring(0, 3) : null)
//                 .filter(Boolean)
//         );
//         // แปลง Set กลับเป็น Array และเพิ่ม "All" เข้าไปในรายการแรก
//         return ["All", ...Array.from(prefixes).sort()];
//     }, [data]); // คำนวณใหม่เมื่อ data เปลี่ยน

//     // 5. 💡 การกรองข้อมูลรวมตาม Filter ทั้งสองตัว (ปรับปรุง) 🌟
//     const filteredData = useMemo(() => {
//         let currentData = data;

//         // A. กรองด้วย PROCESS_NAME
//         if (selectedProcess !== "All") {
//             currentData = currentData.filter(item => item.PROCESS_NAME === selectedProcess);
//         }

//         // B. กรองด้วย MO_NO Prefix 3 ตัวแรก
//         if (selectedMoNoPrefix !== "All") {
//             currentData = currentData.filter(item => 
//                 // ตรวจสอบ MO_NO ก่อนเพื่อให้แน่ใจว่าไม่เป็น null/undefined
//                 item.MO_NO && item.MO_NO.substring(0, 3) === selectedMoNoPrefix
//             );
//         }
        
//         return currentData;
//     }, [data, selectedProcess, selectedMoNoPrefix]); // ต้องพึ่งพาทั้งสอง State

//     // 💡 ฟังก์ชันจัดการการเปลี่ยนแปลงของ Dropdown PROCESS_NAME (เดิม)
//     const handleProcessChange = (event) => {
//         setSelectedProcess(event.target.value);
//     };

//     // 💡 ฟังก์ชันจัดการการเปลี่ยนแปลงของ Dropdown MO_NO Prefix (ใหม่)
//     const handleMoNoPrefixChange = (event) => {
//         setSelectedMoNoPrefix(event.target.value);
//     };

//     // ------------------------------------------------------------------

//     return (
//         <div>
//             <h2>📝 Prslist Data</h2>

//             {loading && <p>กำลังโหลดข้อมูล...</p>}
//             {error && <p style={{ color: "red" }}>❌ Error: {error}</p>}

//             {/* 🌟 Dropdown Filter Component ทั้งสองตัว 🌟 */}
//             {!loading && data.length > 0 && (
//                 <div style={{ marginBottom: "20px", padding: "10px", border: "1px solid #ccc" }}>
//                     {/* Filter 1: PROCESS_NAME */}
//                     <label htmlFor="process-filter" style={{ marginRight: "10px", fontWeight: "bold" }}>
//                         Filter by Process Name:
//                     </label>
//                     <select
//                         id="process-filter"
//                         value={selectedProcess}
//                         onChange={handleProcessChange}
//                         style={{ padding: "8px", borderRadius: "4px", minWidth: "200px", marginRight: "20px" }}
//                     >
//                         {processNames.map(name => (
//                             <option key={`proc-${name}`} value={name}>
//                                 {name}
//                             </option>
//                         ))}
//                     </select>

//                     {/* Filter 2: MO_NO Prefix (ใหม่) */}
//                     <label htmlFor="mono-filter" style={{ marginRight: "10px", fontWeight: "bold" }}>
//                         Filter by MO_NO (3 Chars):
//                     </label>
//                     <select
//                         id="mono-filter"
//                         value={selectedMoNoPrefix}
//                         onChange={handleMoNoPrefixChange}
//                         style={{ padding: "8px", borderRadius: "4px", minWidth: "100px" }}
//                     >
//                         {moNoPrefixes.map(prefix => (
//                             <option key={`mono-${prefix}`} value={prefix}>
//                                 {prefix}
//                             </option>
//                         ))}
//                     </select>


//                     <span style={{ marginLeft: "15px" }}>
//                         (Showing **{filteredData.length}** of {data.length} records)
//                     </span>
//                 </div>
//             )}
            
//             {/* ----------------------------------------------------------- */}
//             {/* ส่วนแสดงตาราง - ใช้ filteredData แทน data */}
//             {/* ----------------------------------------------------------- */}
//             <table border="1" cellPadding="6" style={{ width: "100%", marginTop: "20px" }}>
//                 <thead>
//                     <tr>
//                         <th>ITEM_NO</th>
//                         <th>OK_QTY</th>
//                         <th>ITEM_SPEC</th>
//                         <th>ITEM_NAME</th>
//                         <th>MODEL</th>
//                         <th><span style={{ color: 'red' }}>MO_NO</span></th> {/* เน้นคอลัมน์นี้ */}
//                         <th>TYPE</th>
//                         <th>PROCESS_NAME</th>
//                         <th>PRODUCTION_DATE</th>
//                     </tr>
//                 </thead>

//                 <tbody>
//                     {filteredData.length > 0 ? (
//                         filteredData.map((item, idx) => (
//                             <tr key={idx}>
//                                 <td>{item.ITEM_NO}</td>
//                                 <td>{item.OK_QTY}</td>
//                                 <td>{item.ITEM_SPEC}</td>
//                                 <td>{item.ITEM_NAME}</td>
//                                 <td>{item.MODEL}</td>
//                                 <td>**{item.MO_NO}**</td> 
//                                 <td>{item.TYPE}</td>
//                                 <td>{item.PROCESS_NAME}</td>
//                                 <td>{item.PRODUCTION_DATE}</td>
//                             </tr>
//                         ))
//                     ) : (
//                         <tr><td colSpan="9">
//                             {loading ? "กำลังโหลด..." : "❌ ไม่พบข้อมูลสำหรับ Filter ที่เลือก"}
//                         </td></tr>
//                     )}
//                 </tbody>
//             </table>
//         </div>
//     );
// }