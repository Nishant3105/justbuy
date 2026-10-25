const mongoose=require('mongoose')

const querySchema = new mongoose.Schema({
    contactname: String,
    email: String,
    query: String
},{timestamps: true})

module.exports = mongoose.model("Query", querySchema)