import React, { useEffect, useState, useMemo } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import './index.css';
import ReplyAllIcon from '@mui/icons-material/ReplyAll';
import config from "../config";

export default function IntegratedList() {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedProcess, setSelectedProcess] = useState("All");

    // 🌟 State สำหรับ Dropdown ใหม่ Import มา
    const [groveModels, setGroveModels] = useState([]);
    const [groveNgs, setGroveNgs] = useState([]);

    // State สำหรับเก็บค่าที่เลือก (ถ้าต้องการใช้ Filter ในอนาคต)
    const [selectedGroveModel, setSelectedGroveModel] = useState("");
    const [selectedGroveNg, setSelectedGroveNg] = useState("");

    const fetchData = async () => {
        setLoading(true);
        setError(null);
        try {
            // 1. ดึงข้อมูลหลัก
            const response = await axios.get(`${config.api_path}/api/prs-with-ng`);
            setData(response.data);

            // 2. ดึงข้อมูล Dropdown (ทำ Parallel ได้เพื่อให้เร็วขึ้น)
            const [modelRes, ngRes] = await Promise.all([
                axios.get(`${config.api_path}/api/grove-model`),
                axios.get(`${config.api_path}/api/grove-ng`)
            ]);

            if (modelRes.data && modelRes.data.Data) {
                setGroveModels(modelRes.data.Data);
            }

            if (ngRes.data && ngRes.data.Data) {
                setGroveNgs(ngRes.data.Data);
            }

        } catch (err) {
            console.error("Error fetching data:", err);
            setError("ไม่สามารถดึงข้อมูลได้สำเร็จ: " + err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    useEffect(() => {
        console.log("Received Data:", data); // ดูข้อมูลทั้งหมด
    }, [data]);

    // 🔍 2. Logic การ Filter
    const processNames = useMemo(() => {
        const names = new Set(data.map(item => item.PROCESS_NAME).filter(Boolean));
        return ["All", ...Array.from(names).sort()];
    }, [data]);

    const filteredData = useMemo(() => {
        let result = data;

        if (selectedProcess !== "All") {
            result = result.filter(item => item.PROCESS_NAME === selectedProcess);
        }

        if (selectedGroveModel) {
            result = result.filter(item => item.ITEM_NAME === selectedGroveModel);
        }

        return result;
    }, [data, selectedProcess, selectedGroveModel]);

    // ✂️ 3. Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;
    const currentTableData = useMemo(() => {
        const firstPageIndex = (currentPage - 1) * itemsPerPage;
        const lastPageIndex = firstPageIndex + itemsPerPage;
        return filteredData.slice(firstPageIndex, lastPageIndex);
    }, [currentPage, filteredData]);

    const totalPages = Math.ceil(filteredData.length / itemsPerPage);

    return (
        <div style={{ padding: "5px" }}>

            <section>
                <div className="header-container">
                <h2 className="header-title">
                    📝 Production Records (PrsList)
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

                {!loading && !error && (
                    <>
                        <div className="row" style={{ marginBottom: "15px" }}>
                            <div className="col-4">
                                <label style={{ fontWeight: "bold" }}>Filter by Process:</label>
                                <select
                                    className="form-control"
                                    value={selectedProcess}
                                    onChange={(e) => setSelectedProcess(e.target.value)}
                                >
                                    {processNames.map(name => <option key={name} value={name}>{name}</option>)}
                                </select>
                            </div>

                            <div className="col-4">
                                <label style={{ fontWeight: "bold" }}>Grove Ng</label>
                                <select
                                    className="form-control"
                                    value={selectedGroveNg}
                                    onChange={(e) => setSelectedGroveNg(e.target.value)}
                                >
                                    <option value="">-- Select NG --</option>
                                    {groveNgs.map((item) => (
                                        <option key={item.id} value={item.NG_Code}>
                                            {item.NG_Code}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="col-4">
                                <label style={{ fontWeight: "bold" }}>Grove Model</label>
                                <select
                                    className="form-control"
                                    value={selectedGroveModel}
                                    onChange={(e) => setSelectedGroveModel(e.target.value)}
                                >
                                    <option value="">-- Select Model --</option>
                                    {groveModels.map((item) => (
                                        <option key={item.id} value={item.ITEM_NAME}>
                                            {item.ITEM_NAME}
                                        </option>
                                    ))}
                                </select>
                            </div>



                        </div>

                        <div>
                            <table className="table table-bordered table-striped border-black table-bordered-black mt-3">
                                <thead className="bg-table">
                                    <tr>
                                        <th>ITEM_NO</th>
                                        <th>OK_QTY</th>
                                        <th>NG_QTY</th>
                                        <th>ITEM_NAME</th>
                                        <th>PROCESS_NAME</th>
                                        <th>MO_NO</th>
                                        <th>DATE</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {currentTableData.map((item, idx) => (
                                        <tr key={idx}>
                                            <td>{item.ITEM_NO}</td>
                                            <td>{item.OK_QTY}</td>
                                            <td style={{ color: item.NG_QTY_MERGED > 0 ? "red" : "inherit", fontWeight: item.NG_QTY_MERGED > 0 ? "bold" : "normal" }}>{item.NG_QTY_MERGED}</td>
                                            <td>{item.ITEM_NAME}</td>
                                            <td>{item.PROCESS_NAME}</td>
                                            <td>{item.MO_NO}</td>
                                            <td>{item.PRODUCTION_DATE}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        <div>
                            <button 
                             className="btn btn-outline-primary"
                            disabled={currentPage === 1} onClick={() => setCurrentPage(prev => prev - 1)}>Previous</button>
                            <span>Page {currentPage} of {totalPages}</span>
                            <button 
                             className="btn btn-outline-primary"
                            disabled={currentPage === totalPages} onClick={() => setCurrentPage(prev => prev + 1)}>Next</button>
                        </div>
                    </>
                )}
            </section>
        </div>
    );
}
