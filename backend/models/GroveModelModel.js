const conn = require("../connect");
const { DataTypes } = require("sequelize");

const GroveModel = conn.define("grove_model", {
id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },  
  ITEM_NAME: DataTypes.STRING,
  MODEL: DataTypes.STRING,
  Group_Model: DataTypes.STRING,
  List_Model: DataTypes.BIGINT,

  
}, {
  tableName: "grove_model",
  timestamps: true, // 
});

module.exports = GroveModel;