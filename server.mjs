import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { BUSINESS, SERVICES } from "./config.mjs";

const root=resolve(fileURLToPath(new URL(".",import.meta.url))),dataDir=resolve(root,"data"),bookingsFile=resolve(dataDir,"pedidos.json");
const mime={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".webp":"image/webp",".svg":"image/svg+xml"};
if(!existsSync(dataDir))mkdirSync(dataDir,{recursive:true});
if(!existsSync(bookingsFile))writeFileSync(bookingsFile,"[]\n","utf8");
function readBookings(){try{return JSON.parse(readFileSync(bookingsFile,"utf8"))}catch{return []}}
function writeBookings(list){writeFileSync(bookingsFile,JSON.stringify(list,null,2)+"\n","utf8")}
function readBody(req){return new Promise(function(resolveBody,reject){let body="";req.on("data",function(chunk){body+=chunk;if(body.length>10000){reject(Error("Pedido muito grande"));req.destroy()}});req.on("end",function(){try{resolveBody(JSON.parse(body||"{}"))}catch{reject(Error("JSON inválido"))}});req.on("error",reject)})}
function sendJson(res,status,data){res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"});res.end(JSON.stringify(data))}
function dateIsValid(value){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value||""))return false;
  const parts=value.split("-").map(Number),date=new Date(parts[0],parts[1]-1,parts[2]);
  if(date.getFullYear()!==parts[0]||date.getMonth()+1!==parts[1]||date.getDate()!==parts[2])return false;
  const today=new Date();today.setHours(0,0,0,0);const max=new Date(today);max.setDate(max.getDate()+60);const candidate=new Date(date.getFullYear(),date.getMonth(),date.getDate());
  return candidate>=today&&candidate<=max&&BUSINESS.workingDays.includes(candidate.getDay());
}
function overlaps(date,time,duration,item){if(item.date!==date)return false;const start=Number(time.slice(0,2))*60+Number(time.slice(3,5)),other=Number(item.time.slice(0,2))*60+Number(item.time.slice(3,5));return start<other+item.duration+BUSINESS.bufferMinutes&&other<start+duration+BUSINESS.bufferMinutes}
async function api(req,res,url){
  if(req.method==="GET"&&url.pathname==="/api/availability"){
    const date=url.searchParams.get("date")||"";if(!dateIsValid(date))return sendJson(res,200,{reservations:[]});const now=Date.now(),all=readBookings(),active=all.filter(function(x){return x.expiresAt>now});if(active.length!==all.length)writeBookings(active);
    return sendJson(res,200,{reservations:active.filter(function(x){return x.date===date}).map(function(x){return{date:x.date,time:x.time,duration:x.duration,status:"pending"}})});
  }
  if(req.method==="POST"&&url.pathname==="/api/appointments"){
    let body;try{body=await readBody(req)}catch(e){return sendJson(res,400,{error:e.message})}
    if(!body||typeof body!=="object"||Array.isArray(body))return sendJson(res,400,{error:"Pedido inválido."});
    const service=SERVICES.find(function(x){return x.id===body.serviceId});
    if(!service||!dateIsValid(body.date)||!/^\d{2}:\d{2}$/.test(body.time||""))return sendJson(res,400,{error:"Data, horário ou serviço inválido."});
    const hour=Number(body.time.slice(0,2)),minute=Number(body.time.slice(3,5)),start=hour*60+minute,latest=BUSINESS.closeHour*60-service.duration-BUSINESS.bufferMinutes;
    if(minute%BUSINESS.slotStepMinutes!==0||start<BUSINESS.openHour*60||start>latest||!/^\d{10,11}$/.test(body.phone||"")||String(body.name||"").trim().length<2)return sendJson(res,400,{error:"Confira seus dados e escolha um horário válido."});
    const now=Date.now(),bookings=readBookings().filter(function(x){return x.expiresAt>now});
    if(bookings.some(function(x){return overlaps(body.date,body.time,service.duration,x)})){writeBookings(bookings);return sendJson(res,409,{error:"Esse horário acabou de ser solicitado. Escolha outro."})}
    const booking={id:randomUUID(),date:body.date,time:body.time,serviceId:service.id,duration:service.duration,name:String(body.name).trim().slice(0,80),phone:body.phone,notes:String(body.notes||"").trim().slice(0,500),status:"pending",createdAt:new Date(now).toISOString(),expiresAt:now+BUSINESS.holdMinutes*60000};
    bookings.push(booking);writeBookings(bookings);return sendJson(res,201,{id:booking.id,expiresAt:booking.expiresAt});
  }
  return sendJson(res,404,{error:"Rota não encontrada."});
}
const server=createServer(async function(req,res){
  const url=new URL(req.url,"http://localhost");if(url.pathname.startsWith("/api/"))return api(req,res,url);
  if(req.method!=="GET"&&req.method!=="HEAD"){res.writeHead(405,{Allow:"GET, HEAD"});return res.end()}
  let pathname;try{pathname=decodeURIComponent(url.pathname)}catch{res.writeHead(400);return res.end("URL inválida")}
  if(pathname==="/")pathname="/index.html";const file=resolve(root,"."+pathname);
  if(pathname==="/data"||pathname.startsWith("/data/")){res.writeHead(404);return res.end("Arquivo não encontrado")}
  if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403);return res.end("Acesso negado")}
  if(!existsSync(file)){res.writeHead(404);return res.end("Arquivo não encontrado")}
  res.writeHead(200,{"Content-Type":mime[extname(file).toLowerCase()]||"application/octet-stream","X-Content-Type-Options":"nosniff"});
  if(req.method==="HEAD")return res.end();res.end(readFileSync(file));
});
const port=Number(process.env.PORT||4173);server.listen(port,"0.0.0.0",function(){console.log("Emily Nathália · Nail Designer disponível em http://localhost:"+port)});
