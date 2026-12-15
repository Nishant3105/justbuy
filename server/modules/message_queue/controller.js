exports.messagequeue = (req,res,next)=>{
    console.log(req)
    res.status(202).send("Accepted");
}