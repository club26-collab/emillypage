import { BUSINESS, SERVICES } from "./config.mjs";

const dialog = document.querySelector("#booking-dialog");
const form = document.querySelector("#booking-form");
const localStorageKey = "emilly-naildesigner-pedidos";
const dateFormatter = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" });
const monthFormatter = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" });
const moneyFormatter = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
let selectedService = SERVICES[0], selectedDate = "", selectedTime = "", currentMonth = startOfMonth(new Date()), dayReservations = [], connectedToSharedCalendar = false;

function startOfDay(date){return new Date(date.getFullYear(),date.getMonth(),date.getDate())}
function startOfMonth(date){return new Date(date.getFullYear(),date.getMonth(),1)}
function dateKey(date){return date.getFullYear()+"-"+String(date.getMonth()+1).padStart(2,"0")+"-"+String(date.getDate()).padStart(2,"0")}
function dateFromKey(key){const p=key.split("-").map(Number);return new Date(p[0],p[1]-1,p[2])}
function timeToMinutes(time){const p=time.split(":").map(Number);return p[0]*60+p[1]}
function timeFromMinutes(m){return String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0")}

function renderServices(){
  const grid=document.querySelector("#service-grid");
  grid.innerHTML=SERVICES.map(function(s,i){return '<article class="service-card"><div class="service-image-wrap"><img class="service-image" src="'+s.image+'" alt="'+s.imageAlt+'" loading="lazy"><span class="service-number">0'+(i+1)+' / 04</span></div><div class="service-info"><div class="service-category">'+s.category+'</div><h3>'+s.name+'</h3><p>'+s.description+'</p><div class="service-meta"><div class="service-price"><small>A partir de</small><strong>'+moneyFormatter.format(s.price)+'</strong></div><span class="service-duration">◷ &nbsp;'+Math.floor(s.duration/60)+'h'+(s.duration%60?String(s.duration%60).padStart(2,"0"):"")+'</span></div><button class="service-book" type="button" data-service="'+s.id+'">Agendar agora &nbsp; ↗</button></div></article>'}).join("");
  grid.querySelectorAll("[data-service]").forEach(function(button){button.addEventListener("click",function(){openBooking(SERVICES.find(function(s){return s.id===button.dataset.service}))})});
}
function readLocalReservations(){
  try{const values=JSON.parse(localStorage.getItem(localStorageKey)||"[]"),now=Date.now(),fresh=values.filter(function(x){return x.expiresAt>now});localStorage.setItem(localStorageKey,JSON.stringify(fresh));return fresh}catch{return []}
}
function storeLocalReservation(r){const list=readLocalReservations();list.push(r);localStorage.setItem(localStorageKey,JSON.stringify(list))}
function overlaps(time,duration,r){const start=timeToMinutes(time),other=timeToMinutes(r.time);return start<other+r.duration+BUSINESS.bufferMinutes&&other<start+duration+BUSINESS.bufferMinutes}
function isOpenDate(date){const today=startOfDay(new Date()),max=new Date(today);max.setDate(max.getDate()+60);return date>=today&&date<=max&&BUSINESS.workingDays.includes(date.getDay())}
function getFirstSchedulableDate(){const d=startOfDay(new Date());for(let i=0;i<=60;i++){if(isOpenDate(d))return d;d.setDate(d.getDate()+1)}return startOfDay(new Date())}
function setStatus(online){const el=document.querySelector("#availability-status");el.className="availability-status"+(online?" online":"");el.textContent=online?"Agenda compartilhada ativa · pedidos bloqueiam o horário por 30 min.":"Prévia local: horários ocupados aparecem somente neste navegador."}
async function getReservationsFor(date){
  try{const response=await fetch("/api/availability?date="+encodeURIComponent(date),{cache:"no-store"});if(!response.ok)throw Error();const data=await response.json();connectedToSharedCalendar=true;setStatus(true);return data.reservations||[]}
  catch{connectedToSharedCalendar=false;setStatus(false);return readLocalReservations().filter(function(r){return r.date===date&&r.expiresAt>Date.now()})}
}
function renderCalendar(){
  const grid=document.querySelector("#calendar-days");document.querySelector("#calendar-month").textContent=monthFormatter.format(currentMonth);
  const first=new Date(currentMonth.getFullYear(),currentMonth.getMonth(),1),offset=(first.getDay()+6)%7,count=new Date(currentMonth.getFullYear(),currentMonth.getMonth()+1,0).getDate(),cells=[];
  for(let i=0;i<offset;i++)cells.push('<span class="calendar-day outside" aria-hidden="true"></span>');
  for(let d=1;d<=count;d++){const date=new Date(currentMonth.getFullYear(),currentMonth.getMonth(),d),key=dateKey(date),allowed=isOpenDate(date);cells.push('<button class="calendar-day'+(key===selectedDate?" selected":"")+'" type="button" data-date="'+key+'" aria-label="'+dateFormatter.format(date)+'" '+(allowed?"":"disabled")+'>'+d+'</button>')}
  while(cells.length%7)cells.push('<span class="calendar-day outside" aria-hidden="true"></span>');
  grid.innerHTML=cells.join("");grid.querySelectorAll("[data-date]").forEach(function(b){b.addEventListener("click",function(){chooseDate(b.dataset.date)})});
  const min=startOfMonth(new Date()),maxDate=new Date();maxDate.setDate(maxDate.getDate()+60);
  document.querySelector("#month-prev").disabled=currentMonth<=min;document.querySelector("#month-next").disabled=currentMonth>=startOfMonth(maxDate);
}
function renderTimeSlots(){
  const container=document.querySelector("#time-slots"),heading=document.querySelector("#slots-heading"),date=selectedDate?dateFromKey(selectedDate):null;
  heading.textContent=date?dateFormatter.format(date):"Escolha uma data";container.innerHTML="";selectedTime="";if(!date)return;
  const now=new Date(),today=dateKey(now),reservations=dayReservations.filter(function(r){return r.date===selectedDate}),latest=BUSINESS.closeHour*60-selectedService.duration-BUSINESS.bufferMinutes;let available=0;
  for(let m=BUSINESS.openHour*60;m<=latest;m+=BUSINESS.slotStepMinutes){
    const time=timeFromMinutes(m),past=selectedDate===today&&m<=now.getHours()*60+now.getMinutes(),occupied=reservations.some(function(r){return overlaps(time,selectedService.duration,r)}),b=document.createElement("button");
    b.type="button";b.className="time-slot";b.textContent=time;b.disabled=past||occupied;b.setAttribute("aria-label",time+(occupied?", indisponível":""));if(b.disabled)b.title=occupied?"Horário temporariamente ocupado":"Este horário já passou";
    b.addEventListener("click",function(){container.querySelectorAll(".time-slot").forEach(function(x){x.classList.remove("selected")});b.classList.add("selected");selectedTime=time;document.querySelector("#form-error").textContent=""});
    container.appendChild(b);if(!b.disabled)available++;
  }
  if(!available)container.innerHTML='<span class="no-slots">Não há horários disponíveis nesta data. Tente outro dia.</span>';
}
async function chooseDate(key){selectedDate=key;selectedTime="";renderCalendar();document.querySelector("#time-slots").innerHTML='<span class="no-slots">Consultando horários...</span>';dayReservations=await getReservationsFor(key);renderTimeSlots()}
function openBooking(service){
  selectedService=service||SERVICES[0];selectedDate="";selectedTime="";dayReservations=[];currentMonth=startOfMonth(new Date());form.reset();document.querySelector("#form-error").textContent="";
  document.querySelector("#selected-service").innerHTML="<small>Seu serviço</small><strong>"+selectedService.name+"</strong><span>A partir de "+moneyFormatter.format(selectedService.price)+" · "+Math.floor(selectedService.duration/60)+"h"+(selectedService.duration%60?String(selectedService.duration%60).padStart(2,"0"):"")+"</span>";
  document.querySelector("#time-slots").innerHTML='<span class="no-slots">Escolha uma data para ver os horários.</span>';setStatus(connectedToSharedCalendar);renderCalendar();dialog.showModal();chooseDate(dateKey(getFirstSchedulableDate()));
}
function changeMonth(offset){
  currentMonth=new Date(currentMonth.getFullYear(),currentMonth.getMonth()+offset,1);
  selectedDate="";selectedTime="";dayReservations=[];
  document.querySelector("#slots-heading").textContent="Escolha uma data";
  document.querySelector("#time-slots").innerHTML='<span class="no-slots">Escolha uma data para ver os horários.</span>';
  renderCalendar();
}
function normalizePhone(value){return value.replace(/\D/g,"").slice(0,11)}
function formatPhone(value){const d=normalizePhone(value);if(d.length<=2)return d?"("+d:"";if(d.length<=7)return "("+d.slice(0,2)+") "+d.slice(2);if(d.length<=10)return "("+d.slice(0,2)+") "+d.slice(2,6)+"-"+d.slice(6);return "("+d.slice(0,2)+") "+d.slice(2,7)+"-"+d.slice(7)}
function formatDate(key){return new Intl.DateTimeFormat("pt-BR",{weekday:"long",day:"2-digit",month:"long",year:"numeric"}).format(dateFromKey(key))}
function makeWhatsAppMessage(details){
  const lines=["Oi, Emily! Quero solicitar um horário ✨","","👤 Nome: "+details.name,"📱 Meu WhatsApp: "+details.phone,"💅 Serviço: "+selectedService.name+" ("+moneyFormatter.format(selectedService.price)+" — a partir de)","📅 Data: "+formatDate(selectedDate),"🕒 Horário: "+selectedTime];
  if(details.notes)lines.push("📝 Observação: "+details.notes);lines.push("","Você consegue confirmar a disponibilidade? Sei que o horário fica sujeito à sua confirmação. 💕");return lines.join("\n");
}
async function submitBooking(event){
  event.preventDefault();const error=document.querySelector("#form-error"),button=document.querySelector(".submit-booking");error.textContent="";
  if(!selectedDate||!selectedTime){error.textContent="Escolha um dia e um horário para continuar.";return}
  const digits=normalizePhone(document.querySelector("#client-phone").value);if(digits.length<10){error.textContent="Confira o número de WhatsApp informado.";return}
  const details={name:document.querySelector("#client-name").value.trim(),phone:document.querySelector("#client-phone").value.trim(),notes:document.querySelector("#client-notes").value.trim()};
  if(!details.name){error.textContent="Informe seu nome para pedir o horário.";return}
  const reservation={date:selectedDate,time:selectedTime,duration:selectedService.duration,serviceId:selectedService.id,name:details.name,expiresAt:Date.now()+BUSINESS.holdMinutes*60000};
  button.disabled=true;button.firstChild.textContent="Verificando horário… ";
  try{
    const response=await fetch("/api/appointments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({date:selectedDate,time:selectedTime,serviceId:selectedService.id,name:details.name,phone:digits,notes:details.notes})});
    if(response.status===409){await chooseDate(selectedDate);error.textContent="Esse horário acabou de ser solicitado. Escolha outro que esteja livre.";return}
    if(!response.ok)throw Error();connectedToSharedCalendar=true;
  }catch{
    const conflict=readLocalReservations().some(function(r){return r.date===selectedDate&&overlaps(selectedTime,selectedService.duration,r)});
    if(conflict){await chooseDate(selectedDate);error.textContent="Esse horário foi solicitado neste navegador. Escolha outro que esteja livre.";return}storeLocalReservation(reservation);
  }finally{button.disabled=false;button.firstChild.textContent="Pedir horário no WhatsApp "}
  window.location.assign("https://wa.me/"+BUSINESS.whatsapp+"?text="+encodeURIComponent(makeWhatsAppMessage(details)));
}
renderServices();
document.querySelector("#close-dialog").addEventListener("click",function(){dialog.close()});
dialog.addEventListener("click",function(event){if(event.target===dialog)dialog.close()});
document.querySelector("#month-prev").addEventListener("click",function(){changeMonth(-1)});
document.querySelector("#month-next").addEventListener("click",function(){changeMonth(1)});
document.querySelector("#client-phone").addEventListener("input",function(event){event.target.value=formatPhone(event.target.value)});
form.addEventListener("submit",submitBooking);
