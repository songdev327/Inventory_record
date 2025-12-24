const conn = require("../connect");
const { DataTypes } = require("sequelize");

const GroveNgModel = conn.define("grove_ng", {
id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },  
  NG_Code: DataTypes.STRING,
  Ng_Name: DataTypes.STRING,
  Group_Code: DataTypes.STRING,

  
}, {
  tableName: "grove_ng",
  timestamps: true, // 
});

module.exports = GroveNgModel;