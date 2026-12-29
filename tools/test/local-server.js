// Runs the website and its API on http://127.0.0.1:8200, the way Vercel does. See AGENTS.md.
const http=require('http'),fs=require('fs'),path=require('path');const R=path.join(__dirname,'..','..');

const T={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',webp:'image/webp',jpg:'image/jpeg',png:'image/png',mp4:'video/mp4',woff:'font/woff',webmanifest:'application/manifest+json'};
http.createServer((q,s)=>{const u=new URL(q.url,'http://x'),p=u.pathname;let c=[];q.on('data',d=>c.push(d));q.on('end',()=>{const raw=Buffer.concat(c);
 if(p.startsWith('/api/')){let f=null,m;q.query=Object.fromEntries(u.searchParams);if(m=p.match(/^\/api\/(admin|image)\/([^/]+)$/)){f=`${R}/api/${m[1]}/[${m[1]==='admin'?'action':'id'}].js`;q.query[m[1]==='admin'?'action':'id']=m[2]}else if(/^\/api\/(catalogue|enquiry)$/.test(p))f=R+p+'.js';
  if(!f){s.statusCode=404;return s.end('no')}Object.defineProperty(q,'body',{get(){return raw.length?JSON.parse(raw):undefined}});return require(f)(q,s)}
 let f=path.join(R,'site',p==='/'?'index.html':p==='/admin'?'admin.html':p);if(!f.startsWith(R+'/site')||!fs.existsSync(f)){s.statusCode=404;return s.end('nf')}s.setHeader('Content-Type',T[f.split('.').pop()]||'application/octet-stream');s.setHeader('Cache-Control','no-store');
 if(/admin/.test(p))s.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors 'none'");s.end(fs.readFileSync(f))})}).listen(+process.env.PORT||8200,'127.0.0.1');
