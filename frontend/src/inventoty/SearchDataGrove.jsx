import React, { useEffect, useState, useMemo } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import './index.css';
import ReplyAllIcon from '@mui/icons-material/ReplyAll';
import config from "../config";


import {
    BarChart, Bar, Line,
    XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from "recharts";


export default function SearchDataGrove() {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    // const [selectedProcess, setSelectedProcess] = useState("All");

    // 🌟 State สำหรับ Dropdown ใหม่ Import มา
    const [groveModels, setGroveModels] = useState([]);
    const [groveNgs, setGroveNgs] = useState([]);

    // State สำหรับเก็บค่าที่เลือก (ถ้าต้องการใช้ Filter ในอนาคต)
    const [selectedGroveModel, setSelectedGroveModel] = useState("");
    const [selectedGroveNg, setSelectedGroveNg] = useState("");

    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");

    const [summary, setSummary] = useState({
        columns: [],
        rows: {
            input: {},
            output: {},
            reject: {},
            yield: {}
        }
    });

    const fetchData = async () => {
        setLoading(true);
        setError(null);
        try {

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

    useEffect(() => {
        if (!selectedGroveModel && !selectedGroveNg) return;


        const load = async () => {
            setLoading(true);
            try {
                const res = await axios.get(
                    `${config.api_path}/api/search-grove`,
                    {
                        params: {
                            model: selectedGroveModel,
                            ng: selectedGroveNg,
                            startDate,
                            endDate
                        },
                    }
                );
                setData(res.data);
            } catch (e) {
                setError(e.message);
            } finally {
                setLoading(false);
            }
        };

        load();
    }, [selectedGroveModel, selectedGroveNg]);

    useEffect(() => {
        if (!selectedGroveModel) return;

        const loadSummary = async () => {
            try {
                const res = await axios.get(
                    `${config.api_path}/api/search-grove-summary`,
                    {
                        params: {
                            model: selectedGroveModel,
                            startDate,
                            endDate
                        }
                    }
                );
                setSummary(res.data);
            } catch (e) {
                console.error(e);
            }
        };

        loadSummary();
    }, [selectedGroveModel]);



    const filteredData = useMemo(() => {
        let result = data;

        // if (selectedProcess !== "All") {
        //     result = result.filter(item => item.PROCESS_NAME === selectedProcess);
        // }

        if (selectedGroveModel) {
            result = result.filter(item => item.ITEM_NAME === selectedGroveModel);
        }

        return result;
    }, [data, selectedGroveModel]);

    // ✂️ 3. Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;
    const currentTableData = useMemo(() => {
        const firstPageIndex = (currentPage - 1) * itemsPerPage;
        const lastPageIndex = firstPageIndex + itemsPerPage;
        return filteredData.slice(firstPageIndex, lastPageIndex);
    }, [currentPage, filteredData]);

    const totalPages = Math.ceil(filteredData.length / itemsPerPage);


    const topNgCodes = useMemo(() => {
        const counter = {};

        data.forEach(r => {
            if (!r.NG_CODE) return;
            const qty = Number(r.NG_QTY || 0);
            counter[r.NG_CODE] = (counter[r.NG_CODE] || 0) + qty;
        });

        return Object.entries(counter)
            .sort((a, b) => b[1] - a[1])   // มาก → น้อย
            .slice(0, 10)                  // Top 10
            .map(([code]) => code);
    }, [data]);


    const monthlyChartData = useMemo(() => {
        if (!data.length) return [];

        const map = {};

        data.forEach(r => {
            if (!r.PRODUCTION_DATE) return;

            const digits = r.PRODUCTION_DATE.replace(/[^0-9]/g, "");
            let year, month;

            if (digits.length === 6) {
                year = `20${digits.slice(4, 6)}`;
                month = digits.slice(2, 4);
            } else if (digits.length === 8) {
                year = digits.slice(4, 8);
                month = digits.slice(2, 4);
            } else return;

            const monthKey = `${year}${month}`;

            if (!map[monthKey]) {
                map[monthKey] = {
                    name: monthKey,
                    output: 0,
                    reject: 0,
                    yield: 0
                };
            }

            const okQty = Number(r.OK_QTY || 0);
            const ngQty = Number(r.NG_QTY || 0);

            // ✅ แยกชัด
            map[monthKey].output += okQty;
            map[monthKey].reject += ngQty;

            // 🔴 stack ตาม NG_CODE (Top 10)
            if (r.NG_CODE && topNgCodes.includes(r.NG_CODE)) {
                map[monthKey][r.NG_CODE] =
                    (map[monthKey][r.NG_CODE] || 0) + ngQty;
            }
        });

        // ✅ คำนวณ Input + Yield
        Object.values(map).forEach(row => {
            row.input = row.output + row.reject;
            row.yield =
                row.input > 0
                    ? +(row.reject / row.input * 100).toFixed(2)
                    : 0;
        });

        return Object.values(map).sort((a, b) => a.name.localeCompare(b.name));
    }, [data, topNgCodes]);



    const monthlyNgKeys = useMemo(() => {
        return topNgCodes;
    }, [topNgCodes]);


    const ngCodeNameMap = useMemo(() => {
        const map = {};

        data.forEach(r => {
            if (!r.NG_CODE) return;

            // เก็บชื่อครั้งแรกพอ (Top 10 ใช้ร่วมกัน)
            if (!map[r.NG_CODE]) {
                map[r.NG_CODE] = r.NG_NAME || r.NG_CODE;
            }
        });

        return map;
    }, [data]);


    const dailyChartData = useMemo(() => {
        const map = {};

        data.forEach(r => {
            if (!r.PROD_DATE) return;

            const day = r.PROD_DATE.slice(-2);

            if (!map[day]) {
                map[day] = {
                    name: day,
                    output: 0,
                    reject: 0,
                    yield: 0
                };
            }

            const okQty = Number(r.OK_QTY || 0);
            const ngQty = Number(r.NG_QTY || 0);

            map[day].output += okQty;
            map[day].reject += ngQty;

            if (r.NG_CODE && topNgCodes.includes(r.NG_CODE)) {
                map[day][r.NG_CODE] =
                    (map[day][r.NG_CODE] || 0) + ngQty;
            }
        });

        Object.values(map).forEach(row => {
            row.input = row.output + row.reject;
            row.yield =
                row.input > 0
                    ? +(row.reject / row.input * 100).toFixed(2)
                    : 0;
        });

        return Object.values(map).sort((a, b) => a.name - b.name);
    }, [data, topNgCodes]);



    const dailyNgKeys = useMemo(() => {
        return topNgCodes;
    }, [topNgCodes]);

    const NG_COLORS = [
        "#f48b89ff",
        "#42a5f5",
        "#66bb6a",
        "#ffa726",
        "#ab47bc",
        "#26a69a",
        "#8d6e63",
        "#78909c"
    ];

    const CustomTooltip = ({ active, payload, label }) => {
        if (!active || !payload || !payload.length) return null;

        return (
            <div
                onWheel={(e) => {
                    e.stopPropagation();   // 🔑 สำคัญมาก
                }}
                onMouseDown={(e) => e.stopPropagation()}
                onMouseMove={(e) => e.stopPropagation()}
                style={{
                    background: "#ffffff",
                    border: "1px solid #ccc",
                    borderRadius: "6px",
                    padding: "10px 14px",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.25)",
                    fontSize: "15px",
                    lineHeight: "1.6",
                    maxHeight: "400px",
                    overflowY: "auto",
                    pointerEvents: "auto",   // 🔑 ต้องมี
                    zIndex: 9999
                }}
            >
                <div style={{ fontWeight: "bold", marginBottom: 6 }}>
                    {label}
                </div>

                {payload.map((item, idx) => (
                    <div
                        key={idx}
                        style={{
                            color: item.color,
                            whiteSpace: "nowrap"
                        }}
                    >
                        {item.name} :{" "}
                        {item.name === "%Yield NG"
                            ? `${item.value}%`
                            : item.value.toLocaleString()}
                    </div>
                ))}
            </div>
        );
    };

    const CustomDailyTooltip = ({ active, payload, label }) => {
        if (!active || !payload || !payload.length) return null;

        return (
            <div
                onWheel={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
                onMouseMove={(e) => e.stopPropagation()}
                style={{
                    background: "#ffffff",
                    border: "1px solid #ccc",
                    borderRadius: "6px",
                    padding: "10px 14px",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.25)",
                    fontSize: "15px",
                    lineHeight: "1.6",
                    maxHeight: "400px",
                    overflowY: "auto",
                    pointerEvents: "auto",
                    zIndex: 9999
                }}
            >
                <div style={{ fontWeight: "bold", marginBottom: 6 }}>
                    {label}
                </div>

                {payload
                    .filter(p => p.value > 0)               // 🔑 ตัดค่า 0 ทิ้ง
                    .sort((a, b) => b.value - a.value)      // 🔑 เรียงมาก → น้อย
                    .map((item, idx) => (
                        <div
                            key={idx}
                            style={{
                                color: item.color,
                                whiteSpace: "nowrap"
                            }}
                        >
                            {item.name} :{" "}
                            {item.name === "%Yield NG"
                                ? `${item.value}%`
                                : item.value.toLocaleString()}
                        </div>
                    ))}
            </div>
        );
    };



    return (
        <div style={{ padding: "5px" }}>

            <section>
                <div className="header-container">
                    <h2 className="header-title">
                        📝 Search Data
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

                            <div className="col-3">
                                <label style={{ fontWeight: "bold" }}>Start date</label>
                                <input
                                    type="date"
                                    className="form-control"
                                    value={startDate}
                                    onChange={e => setStartDate(e.target.value)}
                                />
                            </div>
                            <div className="col-3">
                                <label style={{ fontWeight: "bold" }}>End date</label>
                                <input
                                    type="date"
                                    className="form-control"
                                    value={endDate}
                                    onChange={e => setEndDate(e.target.value)}
                                />
                            </div>
                            <div className="col-3">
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

                            <div className="col-3">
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

                        </div>

                        <div className="charts-section">

                            {(monthlyChartData.length > 0 || dailyChartData.length > 0) && (
                                <div className="charts-row">

                                    {/* LEFT : Monthly (Stacked by NG) */}
                                    {monthlyChartData.length > 0 && (
                                        <div className="chart-container half-width">
                                            <h5 className="fw-bold">Monthly Reject & Yield (Stacked by NG)</h5>

                                            <ResponsiveContainer width="100%" height={350}>
                                                <BarChart data={monthlyChartData}>
                                                    <CartesianGrid strokeDasharray="3 3" />
                                                    <XAxis dataKey="name" />

                                                    {/* 🔴 LEFT : Reject Qty */}
                                                    <YAxis
                                                        yAxisId="left"
                                                        tickFormatter={(v) => v.toLocaleString()}
                                                        label={{
                                                            value: "Reject Qty",
                                                            angle: -90,
                                                            position: "insideLeft"
                                                        }}
                                                    />

                                                    {/* 🔵 RIGHT : %Yield */}
                                                    <YAxis
                                                        yAxisId="right"
                                                        orientation="right"
                                                        domain={[0, 20]}   // ปรับตามข้อมูลจริง
                                                        tickFormatter={(v) => `${v}%`}
                                                        label={{
                                                            value: "%Yield NG",
                                                            angle: 90,
                                                            position: "insideRight"
                                                        }}
                                                    />

                                                    <Tooltip
                                                        content={<CustomTooltip />}
                                                        wrapperStyle={{
                                                            zIndex: 9999,
                                                            pointerEvents: "auto"   // 🔑 สำคัญ
                                                        }}
                                                        allowEscapeViewBox={{ x: true, y: true }}
                                                    />

                                                    <Legend />

                                                    {/* 🔴 STACK BAR : NG_CODE */}
                                                    {monthlyNgKeys.map((ng, idx) => (
                                                        <Bar
                                                            key={ng}
                                                            dataKey={ng}
                                                            stackId="ng"
                                                            yAxisId="left"
                                                            fill={NG_COLORS[idx % NG_COLORS.length]}
                                                            name={ngCodeNameMap[ng] || ng}
                                                        />
                                                    ))}

                                                    {/* 🔵 LINE : %Yield */}
                                                    <Line
                                                        yAxisId="right"
                                                        type="monotone"
                                                        dataKey="yield"
                                                        stroke="#1e88e5"
                                                        strokeWidth={3}
                                                        dot={{ r: 5, fill: "#1e88e5" }}
                                                        activeDot={{ r: 7 }}
                                                        name="%Yield NG"
                                                    />
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </div>
                                    )}



                                    {/* RIGHT */}
                                    {dailyChartData.length > 0 && (
                                        <div className="chart-container half-width">
                                            <h5 className="fw-bold">Daily Reject & Yield (Stacked by NG)</h5>

                                            <ResponsiveContainer width="100%" height={350}>
                                                <BarChart data={dailyChartData}>
                                                    <CartesianGrid strokeDasharray="3 3" />
                                                    <XAxis dataKey="name" />

                                                    {/* 🔴 LEFT : Reject Qty */}
                                                    <YAxis
                                                        yAxisId="left"
                                                        tickFormatter={(v) => v.toLocaleString()}
                                                        label={{
                                                            value: "Reject Qty",
                                                            angle: -90,
                                                            position: "insideLeft",
                                                            offset: 10
                                                        }}
                                                    />

                                                    {/* 🔵 RIGHT : %Yield NG */}
                                                    <YAxis
                                                        yAxisId="right"
                                                        orientation="right"
                                                        domain={[0, 10]}              // 🔑 สำคัญมาก (ปรับตามข้อมูลจริง)
                                                        tickFormatter={(v) => `${v}%`}
                                                        label={{
                                                            value: "%Yield NG",
                                                            angle: 90,
                                                            position: "insideRight",
                                                            offset: 10
                                                        }}
                                                    />

                                                    <Tooltip
                                                        content={<CustomDailyTooltip />}
                                                        wrapperStyle={{
                                                            zIndex: 9999,
                                                            pointerEvents: "auto"
                                                        }}
                                                        allowEscapeViewBox={{ x: true, y: true }}
                                                    />

                                                    <Legend />

                                                    {/* 🔴 STACKED BAR : NG_CODE */}
                                                    {dailyNgKeys.map((ng, idx) => (
                                                        <Bar
                                                            key={ng}
                                                            dataKey={ng}
                                                            stackId="ng"
                                                            yAxisId="left"
                                                            fill={NG_COLORS[idx % NG_COLORS.length]}
                                                            name={ngCodeNameMap[ng] || ng}
                                                        />
                                                    ))}

                                                    {/* 🔵 LINE : %Yield NG */}
                                                    <Line
                                                        yAxisId="right"
                                                        type="monotone"
                                                        dataKey="yield"
                                                        stroke="#ff0000ff"
                                                        strokeWidth={3}
                                                        dot={{ r: 5, fill: "#e51e1eff" }}
                                                        activeDot={{ r: 7 }}
                                                        name="%Yield NG"
                                                    />
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </div>
                                    )}

                                </div>
                            )}

                        </div>

                        <div>

                            <div className="summary">
                                {summary?.columns?.length > 0 && (
                                    <table className="table table-bordered table-sm mt-4 text-end">
                                        <thead className="table-warning">
                                            <tr>
                                                <th className="text-start">Date</th>
                                                {summary.columns.map(col => (
                                                    <th key={col}>{col}</th>
                                                ))}
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {[
                                                { key: "input", label: "Input Qty" },
                                                { key: "output", label: "Output Qty" },
                                                { key: "reject", label: "Reject Qty", red: true },
                                                { key: "yield", label: "%Yield NG", percent: true }
                                            ].map(row => (
                                                <tr key={row.key}>
                                                    <td className="text-start fw-bold">{row.label}</td>

                                                    {summary.columns.map(col => (
                                                        <td
                                                            key={col}
                                                            style={{
                                                                color:
                                                                    row.red && summary.rows[row.key]?.[col] > 0
                                                                        ? "red"
                                                                        : "black"
                                                            }}
                                                        >
                                                            {row.percent
                                                                ? (summary.rows[row.key]?.[col] || 0).toFixed(2)
                                                                : (summary.rows[row.key]?.[col] || 0).toLocaleString()}
                                                        </td>
                                                    ))}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>

                            <table className="table table-bordered table-striped border-black table-bordered-black mt-1">
                                <thead className="bg-table">
                                    <tr>
                                        <th>PRODUCTION_DATE(PrsList)</th>
                                        <th>ITEM_NAME(PrsList)</th>
                                        <th>MODEL(PrsList)</th>
                                        <th>OK_QTY(PrsList)</th>
                                        <th>PROCESS_NAME(PrsList)</th>
                                        <th>PROD_DATE(NgList)</th>
                                        <th>NG_CODE(NgList)</th>
                                        <th>NG_NAME(NgList)</th>
                                        <th>NG_QTY(NgList)</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {currentTableData.map((row, i) => (
                                        <tr key={i}>
                                            <td>{row.PRODUCTION_DATE}</td>
                                            <td>{row.ITEM_NAME}</td>
                                            <td>{row.MODEL}</td>
                                            <td>{row.OK_QTY}</td>
                                            <td>{row.PROCESS_NAME}</td>
                                            <td>{row.PROD_DATE}</td>
                                            <td>{row.NG_CODE}</td>
                                            <td>{row.NG_NAME}</td>
                                            <td style={{ color: row.NG_QTY > 0 ? "red" : "black" }}>
                                                {row.NG_QTY}
                                            </td>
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
