import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import ReplyAllIcon from '@mui/icons-material/ReplyAll';
import config from "../config";
// import config from "./config" // ไม่ได้ใช้งานในโค้ดนี้

// 🚨 แก้ไขชื่อฟังก์ชันตามหลักการตั้งชื่อ Component ของ React (PascalCase)
export default function NgList() {
    const [data, setData] = useState([]);

    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);

    // 🌟 STATE สำหรับ Pagination 🌟
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(50);

    // 💡 ฟังก์ชันสำหรับการเรียก API
    const fetchNgList = async () => {
        setLoading(true);
        setError(null);
        try {
            // 🛑 แก้ไข URL: เพิ่ม /api นำหน้า เพื่อให้ตรงกับ Route ใน server.js
            const res = await axios.get(`${config.api_path}/api/nglist`); // <--- แก้ไขตรงนี้

            console.log("Response Status:", res.status);
            console.log("Response Data Structure:", res.data); // ตรวจสอบโครงสร้างข้อมูลที่ได้รับ

            let prsData = res.data;

            // 💡 การ Set State ที่ปรับปรุงแล้ว:
            // 1. ตรวจสอบว่า Response เป็น Object และมี Key ชื่อ 'Data' หรือไม่?
            //    (นี่เป็นรูปแบบ API ทั่วไปที่มักส่ง Array อยู่ใน Key ย่อย)
            if (res.data && typeof res.data === 'object' && 'Data' in res.data && Array.isArray(res.data.Data)) {
                prsData = res.data.Data; // ถ้ามี 'Data' และเป็น Array ให้ใช้ตัวนี้
            }
            // 2. ถ้าไม่ใช่รูปแบบข้างบน ให้ถือว่า res.data เป็น Array โดยตรง

            // ตรวจสอบว่าข้อมูลที่จะ set เป็น Array จริงๆ ก่อน set
            if (Array.isArray(prsData)) {
                setData(prsData);
                console.log(`✅ Data Set successfully. Total items: ${prsData.length}`);
            } else {
                console.warn("⚠️ Warning: Data received is not a valid Array.", prsData);
                setData([]);
                setError("Data format error: Response is not a valid list.");
            }

        } catch (err) {
            console.error("❌ Error fetching prslist list:", err.message);
            // แสดงรายละเอียด Error จาก Backend/Network
            if (err.response) {
                console.error("❌ API Response Status:", err.response.status);
                console.error("❌ API Response Data:", err.response.data);
                setError(`API Error: ${err.response.status}`);
            } else {
                setError(`Network Error: ${err.message}`);
            }
            setData([]); // เคลียร์ข้อมูลหากเกิด Error
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchNgList();
    }, []); // เรียกฟังก์ชันเมื่อ Component ถูก Mount ครั้งแรก

    // 🌟 LOGIC สำหรับ Pagination 🌟
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentItems = data.slice(indexOfFirstItem, indexOfLastItem);
    const totalPages = Math.ceil(data.length / itemsPerPage);

    const paginate = (pageNumber) => setCurrentPage(pageNumber);

    const handleItemsPerPageChange = (event) => {
        setItemsPerPage(Number(event.target.value));
        setCurrentPage(1); // รีเซ็ตไปหน้าแรกเมื่อเปลี่ยนจำนวนรายการต่อหน้า
    };

    return (
        <div style={{ padding: "5px" }}>
            <div className="header-container">
                <h2 className="header-title">
                    📝 Nglist List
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

            {!loading && (
                <table className="table table-bordered table-striped border-black table-bordered-black mt-3">
                   <thead className="bg-table">
                        <tr>
                            <th>ITEM_NO</th>
                            <th>NG_QTY</th>
                            <th>NG_CODE</th>
                            <th>NG_NAME</th>
                            <th>ITEM_NAME</th>
                            <th>MONO</th>
                            <th>PROD_DATE</th>
                        </tr>
                    </thead>

                    <tbody>
                        {/* 💡 การ Rendering ข้อมูล */}
                        {currentItems.length > 0 ? (
                            currentItems.map((item, idx) => (
                                <tr key={idx}>
                                    <td>{item.ITEM_NO}</td>
                                    <td>{item.NG_QTY}</td>
                                    <td>{item.NG_CODE}</td>
                                    <td>{item.NG_NAME}</td>
                                    <td>{item.ITEM_NAME}</td>
                                    <td>{item.MONO}</td>
                                    <td>{item.PROD_DATE}</td>
                                </tr>
                            ))
                        ) : (
                            <tr><td colSpan="7">
                                {/* แสดงสถานะตามข้อมูล */}
                                ❌ ไม่พบข้อมูล
                            </td></tr>
                        )}
                    </tbody>
                </table>
            )}

            {/* 🌟 Pagination Controls 🌟 */}
            {!loading && data.length > 0 && (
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
    );
}