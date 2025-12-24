import React, { useEffect, useState, useMemo } from "react";
import axios from "axios";
import config from "../config";
import Template from "../components/Template";
import Swal from "sweetalert2";
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import Modal from "../components/Modal";
import ReorderIcon from '@mui/icons-material/Reorder';

export default function GroveModel() {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(false);

    const [form, setForm] = useState({
        ITEM_NAME: "",
        MODEL: "",
        Group_Model: "",
        List_Model: "",
    });

    const [editId, setEditId] = useState(null);

    // 🔹 Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    // =========================
    // LOAD DATA
    // =========================
    const loadData = async () => {
        try {
            setLoading(true);
            const res = await axios.get(`${config.api_path}/api/grove-model`);
            setData(res.data.Data || []);
        } catch (err) {
            console.error(err);
            alert("โหลดข้อมูลไม่สำเร็จ");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    // reset page เมื่อเปลี่ยน pageSize
    useEffect(() => {
        setCurrentPage(1);
    }, [pageSize]);

    // =========================
    // PAGINATED DATA
    // =========================
    const totalPages = Math.ceil(data.length / pageSize);

    const paginatedData = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return data.slice(start, start + pageSize);
    }, [data, currentPage, pageSize]);

    // =========================
    // FORM HANDLER
    // =========================
    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const resetForm = () => {
        setForm({
            ITEM_NAME: "",
            MODEL: "",
            Group_Model: "",
            List_Model: "",
        });
        setEditId(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            if (editId) {
                await axios.put(
                    `${config.api_path}/api/grove-model/${editId}`,
                    form
                );

                await Swal.fire({
                    icon: "success",
                    title: "อัปเดตสำเร็จ",
                    text: "แก้ไขข้อมูลเรียบร้อยแล้ว",
                    timer: 1500,
                    showConfirmButton: false,
                });
            } else {
                await axios.post(
                    `${config.api_path}/api/grove-model`,
                    form
                );

                await Swal.fire({
                    icon: "success",
                    title: "บันทึกสำเร็จ",
                    text: "เพิ่มข้อมูลใหม่เรียบร้อยแล้ว",
                    timer: 1500,
                    showConfirmButton: false,
                });
            }

            resetForm();
            loadData();

        } catch (err) {
            console.error(err);

            Swal.fire({
                icon: "error",
                title: "เกิดข้อผิดพลาด",
                text: "บันทึกข้อมูลไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
                confirmButtonColor: "#d33",
            });
        }
    };


    const handleEdit = (row) => {
        setEditId(row.id);
        setForm(row);
    };

    const handleDelete = async (id) => {
        const result = await Swal.fire({
            title: "ยืนยันการลบ?",
            text: "ข้อมูลนี้จะถูกลบถาวร",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#d33",
            cancelButtonColor: "#3085d6",
            confirmButtonText: "ลบ",
            cancelButtonText: "ยกเลิก",
        });

        if (!result.isConfirmed) return;

        try {
            await axios.delete(`${config.api_path}/api/grove-model/${id}`);

            Swal.fire({
                icon: "success",
                title: "ลบสำเร็จ",
                timer: 1200,
                showConfirmButton: false,
            });

            loadData();
        } catch {
            Swal.fire({
                icon: "error",
                title: "ลบไม่สำเร็จ",
                text: "เกิดข้อผิดพลาดในการลบข้อมูล",
            });
        }
    };

    return (
        <>
            <Template>
                <div className="content-wrapper mb-4">
                    {loading && (
                        <div className="text-center my-3">
                            <div className="spinner-border text-primary" role="status">
                                <span className="visually-hidden">Loading...</span>
                            </div>
                        </div>
                    )}

                    <div className="border rounded p-3 mb-3 bg-light">
                        <div className="d-flex justify-content align-items-center">
                            <div>
                                <h3 className="mb-0 fw-bold">
                                    <ReorderIcon className="mr-2" />
                                    Grove Model Management</h3>
                            </div>

                            <button
                                className="btn btn-success ml-5"
                                data-toggle="modal"
                                data-target="#AddGroveModel"
                            >
                                + ADD GROVE MODEL
                            </button>
                        </div>
                    </div>

                    {/* ===== FORM ===== */}

                    {/* ===== TABLE ===== */}
                    <table className="table table-bordered table-striped table-bordered-black">
                        <thead className="table-dark">
                            <tr>
                                <th className="text-center">ID</th>
                                <th className="text-center">ITEM_NAME</th>
                                <th className="text-center">MODEL</th>
                                <th className="text-center">Group_Model</th>
                                <th className="text-center">List_Model</th>
                                <th className="text-center" width="250">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {paginatedData.map(row => (
                                <tr key={row.id}>
                                    <td className="text-center">{row.id}</td>
                                    <td className="text-center">{row.ITEM_NAME}</td>
                                    <td className="text-center">{row.MODEL}</td>
                                    <td className="text-center">{row.Group_Model}</td>
                                    <td className="text-center">{row.List_Model}</td>
                                    <td className="text-center">
                                        <button
                                            className="btn btn-primary me-1"
                                            data-toggle="modal"
                                            data-target="#AddGroveModel"
                                            onClick={() => handleEdit(row)}>
                                            <EditIcon />
                                            Edit</button>
                                        <button className="btn btn-danger ml-2"
                                            onClick={() => handleDelete(row.id)}>
                                            <DeleteIcon />
                                            Delete</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>


                    <div className="d-flex justify-content-between align-items-center mb-2">
                        <div className="d-flex align-items-center">
                            <span style={{ width: "200px" }} className="fw-bold text-primary">Show / Page:</span>
                            <select
                                className="form-select fw-bold text-primary"
                                value={pageSize}
                                onChange={(e) => setPageSize(Number(e.target.value))}
                            >
                                {[10, 20, 50, 100].map(n => (
                                    <option key={n} value={n}>{n}</option>
                                ))}
                            </select>
                        </div>

                        <div className="d-flex align-items-center">
                            <button
                                className="btn btn-outline-primary me-2"
                                disabled={currentPage === 1}
                                onClick={() => setCurrentPage(p => p - 1)}
                            >
                                Previous
                            </button>
                            <span className="fw-bold text-primary me-2">
                                Page {currentPage} / {totalPages || 1}
                            </span>

                            <button
                                className="btn btn-outline-primary"
                                disabled={currentPage === totalPages}
                                onClick={() => setCurrentPage(p => p + 1)}
                            >
                                Next
                            </button>
                        </div>
                    </div>
                </div>
            </Template>

            <Modal id="AddGroveModel" title={editId ? "UPDATE" : "ADD"} modalSize="modal-dialog-custom-xlll">
                <form className="card p-3 mb-3" onSubmit={handleSubmit}>
                    <div className="row g-2">
                        {["ITEM_NAME", "MODEL", "Group_Model", "List_Model"].map((f) => (
                            <div className="col-3" key={f}>
                                <input
                                    className="form-control text-primary"
                                    name={f}
                                    placeholder={f}
                                    value={form[f] || ""}
                                    onChange={handleChange}
                                />
                            </div>
                        ))}
                        <div className="col-md-2">
                            <button className="btn btn-primary w-100">
                                {editId ? "UPDATE" : "ADD"}
                            </button>
                        </div>
                    </div>
                </form>

            </Modal>
        </>
    );
}
