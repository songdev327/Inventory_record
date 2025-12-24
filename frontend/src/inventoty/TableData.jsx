import React, { useEffect, useState, useMemo } from "react";
import axios from "axios";

export default function IntegratedList() {
    const [prsData, setPrsData] = useState([]);
    const [ngData, setNgData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedProcess, setSelectedProcess] = useState("All");

    // 📄 1. State สำหรับ Pagination (แบ่งหน้า)
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 100; // แสดงผลหน้าละ 100 รายการ

    const normalizeDate = (d) =>
        d?.replaceAll("/", "-").split(" ")[0];

    const ngQtyMap = useMemo(() => {
        const map = {};

        ngData.forEach(ng => {
            const key = `${ng.ITEM_NO}|${normalizeDate(ng.PROD_DATE)}`;
            map[key] = (map[key] || 0) + Number(ng.NG_QTY || 0);
        });

        return map;
    }, [ngData]);

    const mergedPrsData = useMemo(() => {
        return prsData.map(prs => {
            const key = `${prs.ITEM_NO}|${normalizeDate(prs.PRODUCTION_DATE)}`;
            return {
                ...prs,
                NG_QTY_MERGED: ngQtyMap[key] || 0
            };
        });
    }, [prsData, ngQtyMap]);

    const fetchData = async () => {
        setLoading(true);
        setError(null);
        try {
            const [prsRes, ngRes] = await Promise.all([
                axios.get("http://localhost:3005/api/prslist"),
                axios.get("http://localhost:3005/api/nglist")
            ]);

            let prsRaw = prsRes.data.Data || prsRes.data;
            if (Array.isArray(prsRaw)) {
                setPrsData(prsRaw.map(item => ({ ...item, OK_QTY: parseInt(item.OK_QTY, 10) || 0 })));
            }

            let ngRaw = ngRes.data.Data || ngRes.data;
            if (Array.isArray(ngRaw)) {
                setNgData(ngRaw);
            }
        } catch (err) {
            setError("ไม่สามารถดึงข้อมูลได้สำเร็จ: " + err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    useEffect(() => {
    console.log("🔎 Sample NG keys", Object.keys(ngQtyMap).slice(0, 5));
    console.log("🔎 Sample PRS key", 
        `${prsData[0]?.ITEM_NO}|${prsData[0]?.PRODUCTION_DATE}`
    );
}, [ngQtyMap, prsData]);

    // 🔍 2. Logic การ Filter
    const processNames = useMemo(() => {
        const names = new Set(prsData.map(item => item.PROCESS_NAME).filter(Boolean));
        return ["All", ...Array.from(names).sort()];
    }, [prsData]);

    const filteredPrsData = useMemo(() => {
        setCurrentPage(1);
        if (selectedProcess === "All") return mergedPrsData;
        return mergedPrsData.filter(
            item => item.PROCESS_NAME === selectedProcess
        );
    }, [mergedPrsData, selectedProcess]);

    // ✂️ 3. คำนวณข้อมูลที่จะแสดงในแต่ละหน้า (ป้องกัน Stack Overflow)
    const currentTableData = useMemo(() => {
        const firstPageIndex = (currentPage - 1) * itemsPerPage;
        const lastPageIndex = firstPageIndex + itemsPerPage;
        return filteredPrsData.slice(firstPageIndex, lastPageIndex);
    }, [currentPage, filteredPrsData]);

    const totalPages = Math.ceil(filteredPrsData.length / itemsPerPage);

    if (loading) return <div style={{ padding: "20px" }}>⏳ กำลังโหลดข้อมูล...</div>;
    if (error) return <div style={{ color: "red", padding: "20px" }}>{error}</div>;

    return (
        <div style={{ padding: "20px", fontFamily: "Arial, sans-serif" }}>

            <section style={{ marginBottom: "50px" }}>
                <h2>📝 Production Records (PrsList)</h2>

                <div style={{ marginBottom: "15px", padding: "15px", backgroundColor: "#f9f9f9", borderRadius: "8px", display: "flex", alignItems: "center", gap: "20px" }}>
                    <div>
                        <label style={{ fontWeight: "bold", marginRight: "10px" }}>Filter by Process:</label>
                        <select
                            value={selectedProcess}
                            onChange={(e) => setSelectedProcess(e.target.value)}
                            style={{ padding: "8px", borderRadius: "4px" }}
                        >
                            {processNames.map(name => <option key={name} value={name}>{name}</option>)}
                        </select>
                    </div>

                    {/* 🔢 Pagination Controls */}
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <button disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)}>Prev</button>
                        <span>หน้า {currentPage} จาก {totalPages || 1}</span>
                        <button disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)}>Next</button>
                        <small style={{ color: "#666" }}>(รวม {filteredPrsData.length} รายการ)</small>
                    </div>
                </div>

                <div>
                    <table className="table table-bordered table-striped border-black table-bordered-black mt-3">
                        <thead className="table-dark">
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
                                <tr key={`prs-${idx}`}>
                                    <td>{item.ITEM_NO}</td>
                                    <td style={{ textAlign: "right", fontWeight: "bold" }}>{item.OK_QTY}</td>
                                    <td style={{ textAlign: "right", color: "red", fontWeight: "bold" }}>
                                        {item.NG_QTY_MERGED}
                                    </td>
                                    <td>{item.ITEM_NAME}</td>
                                    <td style={{ color: "blue" }}>{item.PROCESS_NAME}</td>
                                    <td>{item.MO_NO}</td>
                                    <td>{item.PRODUCTION_DATE}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            <hr />

            <section style={{ marginTop: "30px" }}>
                <h2 style={{ color: "#d32f2f" }}>⚠️ Defect Records (NgList - Top 100)</h2>
                <table border="1" cellPadding="8" style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead style={{ backgroundColor: "#ffebee" }}>
                        <tr>
                            <th>ITEM_NO</th>
                            <th>NG_QTY</th>
                            <th>NG_CODE</th>
                            <th>NG_NAME</th>
                            <th>MONO</th>
                            <th>PROD_DATE</th>
                        </tr>
                    </thead>
                    <tbody>
                        {ngData.slice(0, 100).map((item, idx) => (
                            <tr key={`ng-${idx}`}>
                                <td>{item.ITEM_NO}</td>
                                <td style={{ textAlign: "right", color: "red", fontWeight: "bold" }}>{item.NG_QTY}</td>
                                <td>{item.NG_CODE}</td>
                                <td>{item.NG_NAME}</td>
                                <td>{item.MONO}</td>
                                <td>{item.PROD_DATE}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </section>
        </div>
    );
}