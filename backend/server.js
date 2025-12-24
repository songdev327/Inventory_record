const express = require('express')
var cors = require('cors')
const app = express()
const port = 3005
const sequelize = require('./connect');
require("dotenv").config();



//-------------- Start Update data base ----------------------------------------------------

// const fs = require('fs'); // Update data base
// const path = require('path'); // Update data base
// const GroveNgModel = require('./models/GroveNgModel'); // Update data base

//-------------- End Update data base --------------------------------------------------------------

app.use(cors());
app.use(express.json());

require('./models/GroveModelModel');
require('./models/GroveNgModel');


app.use('/api', require('./controllers/inventory'));
app.use('/api', require('./controllers/prslist'));
app.use('/api', require('./controllers/nglist'));
app.use('/api', require('./controllers/ngListQTY'));
app.use('/api', require('./controllers/GroveModelController'));
app.use('/api', require('./controllers/GroveNgController'));

app.use("/api", require("./controllers/searchGrove"));


//-------------- Start Update data base --------------------------------------------------------------
// อ่านข้อมูลจากไฟล์ JSON และเพิ่มข้อมูลเข้าสู่ฐานข้อมูล // Update data base
// const loadDetailData = async () => {
//   try {
//     const data = fs.readFileSync(path.join(__dirname, 'data', 'GroupNG.json'), 'utf-8');
//     const detailData = JSON.parse(data);

//     for (const part of detailData) {
//       await GroveNgModel.create(part);
//     }
//     console.log('✅ Spare parts data loaded successfully');
//   } catch (err) {
//     console.error('❌ Error loading spare parts data:', err);
//   }
// };

// loadDetailData();

//-------------- End Update data base ---------------------------------------------------



sequelize.sync({ force: false }).then(() => {
    console.log('Database synchronized successfully');
}).catch((err) => {
    console.error('Error synchronizing database:', err);
});



app.listen(port, () => {
    console.log(`🚀 Server running on port ${port}`);
});


