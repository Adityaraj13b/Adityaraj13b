import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
const server=createServer(async(req,res)=>{
 const file=path.join(process.cwd(),decodeURIComponent(req.url==="/"?"preview.html":req.url));
 try {const body=await readFile(file);res.writeHead(200,{"Content-Type":file.endsWith(".svg")?"image/svg+xml":file.endsWith(".html")?"text/html":"application/octet-stream"});res.end(body);}
 catch {res.writeHead(404);res.end("Not found");}
});
server.listen(4173,()=>console.log("Preview running at http://localhost:4173"));
