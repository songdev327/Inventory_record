import React, { useEffect, useState, useMemo } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import './index.css';
import ReplyAllIcon from '@mui/icons-material/ReplyAll';
import config from "../config";

export default function PrsList() {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // 🌟 STATE ใหม่สำหรับ Filter 🌟
    const [selectedProcess, setSelectedProcess] = useState("All"); // ค่าเริ่มต้นคือ "All"

    // 🌟 STATE สำหรับ Pagination 🌟
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(50);

    // 💡 ฟังก์ชันสำหรับการเรียก API (ไม่เปลี่ยนแปลงมากนัก)
    const fetchPrslist = async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await axios.get(`${config.api_path}/api/prslist`);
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

    // 1. 🌟 การดึงรายการ PROCESS_NAME ที่ไม่ซ้ำกัน 🌟
    const processNames = useMemo(() => {
        // ใช้ Set เพื่อเก็บค่า PROCESS_NAME ที่ไม่ซ้ำกัน
        const names = new Set(data.map(item => item.PROCESS_NAME).filter(Boolean));
        // แปลง Set กลับเป็น Array และเพิ่ม "All" เข้าไปในรายการแรก
        return ["All", ...Array.from(names).sort()];
    }, [data]); // คำนวณใหม่เมื่อ data เปลี่ยน

    // 2. 🌟 การกรองข้อมูลตาม Filter ที่เลือก 🌟
    const filteredData = useMemo(() => {
        if (selectedProcess === "All") {
            return data;
        }
        // กรองข้อมูลเฉพาะรายการที่มี PROCESS_NAME ตรงกับที่เลือก
        return data.filter(item => item.PROCESS_NAME === selectedProcess);
    }, [data, selectedProcess]); // คำนวณใหม่เมื่อ data หรือ selectedProcess เปลี่ยน

    // 🌟 LOGIC สำหรับ Pagination 🌟
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = filteredData.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(filteredData.length / itemsPerPage);

    const paginate = (pageNumber) => setCurrentPage(pageNumber);

    const handleItemsPerPageChange = (event) => {
        setItemsPerPage(Number(event.target.value));
        setCurrentPage(1); // รีเซ็ตไปหน้าแรกเมื่อเปลี่ยนจำนวนรายการต่อหน้า
    };

    // 💡 ฟังก์ชันจัดการการเปลี่ยนแปลงของ Dropdown
    const handleProcessChange = (event) => {
        setSelectedProcess(event.target.value);
        setCurrentPage(1); // รีเซ็ตไปหน้าแรกเมื่อเปลี่ยน Filter
    };

    // ------------------------------------------------------------------
    // โค้ดส่วนการแสดงกราฟ/รวมยอดจากคำถามที่แล้ว (ละไว้เพื่อความกระชับ)
    // ------------------------------------------------------------------

    return (
        <>
            <div style={{ padding: "5px" }}>
                {/* 🌟 Beautiful Header 🌟 */}
                <div className="header-container">
                    <h2 className="header-title">
                        📝 Prslist Data
                    </h2>
                    <Link to="/" className="text-danger header-back-btn">
                        <ReplyAllIcon /> BACK
                    </Link>
                </div>

                {loading && (
                    <div className="loading-container">
                        <div className="spinner"></div>
                        <p className="loading-text">กำลังโหลดข้อมูล...</p>
                    </div>
                )}
                {error && <p style={{ color: "red", textAlign: "center", marginTop: "20px" }}>❌ Error: {error}</p>}

                {/* 🌟 Dropdown Filter Component 🌟 */}
                {!loading && data.length > 0 && (
                    <div style={{ marginBottom: "20px", padding: "10px", border: "1px solid #ccc" }}>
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


                        <span style={{ marginLeft: "15px" }}>
                            (Showing **{filteredData.length}** of {data.length} records)
                        </span>
                    </div>
                )}

                {/* ----------------------------------------------------------- */}
                {/* ส่วนแสดงตาราง - ใช้ filteredData แทน data */}
                {/* ----------------------------------------------------------- */}
                <table className="table table-bordered table-striped border-black table-bordered-black mt-3">
                     <thead className="bg-table">
                        <tr>
                            <th>ITEM_NO</th>
                            <th>OK_QTY</th>
                            <th>ITEM_SPEC</th>
                            <th>ITEM_NAME</th>
                            <th>MODEL</th>
                            <th>MO_NO</th>
                            <th>TYPE</th>
                            <th>PROCESS_NAME</th>
                            <th>PRODUCTION_DATE</th>
                        </tr>
                    </thead>

                    <tbody>
                        {currentItems.length > 0 ? (
                            currentItems.map((item, idx) => (
                                <tr key={idx}>
                                    <td>{item.ITEM_NO}</td>
                                    <td>{item.OK_QTY}</td>
                                    <td>{item.ITEM_SPEC}</td>
                                    <td>{item.ITEM_NAME}</td>
                                    <td>{item.MODEL}</td>
                                    <td>{item.MO_NO}</td>
                                    <td>{item.TYPE}</td>
                                    <td>**{item.PROCESS_NAME}**</td> {/* เน้นคอลัมน์นี้ */}
                                    <td>{item.PRODUCTION_DATE}</td>
                                </tr>
                            ))
                        ) : (
                            <tr><td colSpan="9">
                                {loading ? "กำลังโหลด..." : "❌ ไม่พบข้อมูลสำหรับ Process Name ที่เลือก"}
                            </td></tr>
                        )}
                    </tbody>
                </table>

                {/* 🌟 Pagination Controls 🌟 */}
                {!loading && filteredData.length > 0 && (
                    <div className="d-flex justify-content-between align-items-center mt-3 p-3 bg-light rounded border">
                        <div className="d-flex align-items-center">
                            <span className="me-2 fw-bold">Rows per page:</span>
                            <select
                                className="form-select w-auto"
                                value={itemsPerPage}
                                onChange={handleItemsPerPageChange}
                                style={{ cursor: "pointer" }}
                            >
                                {[50, 150, 200].map(size => (
                                    <option key={size} value={size}>{size}</option>
                                ))}
                            </select>
                        </div>

                        <div className="d-flex align-items-center">
                            <span className="me-3">
                                Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
                            </span>

                            <div className="btn-group">
                                <button
                                    className="btn btn-outline-primary"
                                    onClick={() => paginate(currentPage - 1)}
                                    disabled={currentPage === 1}
                                >
                                    Previous
                                </button>
                                <button
                                    className="btn btn-outline-primary"
                                    onClick={() => paginate(currentPage + 1)}
                                    disabled={currentPage === totalPages}
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}
