import React, { useEffect, useState } from "react";
import axios from "axios";
//import config from "./config"

export default function Stock_Inventory_List() {
    const [data, setData] = useState([]);

    useEffect(() => {
        fetchInventory();
    }, []);

    const fetchInventory = async () => {
        try {
            const res = await axios.get("http://localhost:3005/transection");
            //const res = await axios.get("http://localhost:3005/inventory");
            console.log(res.data);
            //setData(res.data);
            //setData(res.data.Data);  // ✅ ดึง array ออกมา
            setData(Array.isArray(res.data.Data) ? res.data.Data : []);
        } catch (err) {
            console.error("Error fetching inventory list", err);
        }
    };

    return (
        <div>
            <h2>Stock Inventory List</h2>

            <table border="1" cellPadding="6" style={{ width: "100%", marginTop: "20px" }}>
                <thead>
                    <tr>
                        <th>ITEM_NO</th>
                        <th>ITEM_NAME</th>
                        <th>DOCUMENT</th>
                        <th>UNIT_PRICE</th>
                        <th>AMOUNT</th>
                        <th>LOCAL_CUR</th>
                    </tr>
                </thead>

                <tbody>
                    {Array.isArray(data) ? data.map((item, idx) => (
                        <tr key={idx}>
                            <td>{item.ITEM_NO}</td>
                            <td>{item.ITEM_NAME}</td>
                            <td>{item.DOCUMENT}</td>
                            <td>{item.UNIT_PRICE}</td>
                            <td>{item.AMOUNT}</td>
                            <td>{item.LOCAL_CUR}</td>
                        </tr>
                    )) : (
                        <tr><td colSpan="6">❌ No data or invalid data format</td></tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}
