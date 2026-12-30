import http from 'node:http'
import fs from 'node:fs'
http.createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html'
 if(!/^(vendor\/)?[\w.-]+\.(html|css|js|txt)$/.test(path)||!fs.existsSync(path)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',({'js':'text/javascript',html:'text/html',css:'text/css',txt:'text/plain'})[path.split('.').pop()]+'; charset=utf-8')
 fs.createReadStream(path).pipe(res)
}).listen(5174,'127.0.0.1')
