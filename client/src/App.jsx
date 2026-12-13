import { useEffect, useState } from "react";
import { Link, NavLink, Route, Routes, useNavigate } from "react-router-dom";
import { CalendarDays, Ticket, LogOut, UserRound, ShieldCheck, Search, MapPin, Clock3, ArrowUpRight, Plus, X, CheckCircle2 } from "lucide-react";
import api from "./api";
function money(n) { return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n || 0); }
function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("evently_user") || "null"));
  const [events, setEvents] = useState([]);
  const [query, setQuery] = useState({ q: "", category: "", venue: "", from: "", to: "", minPrice: "", maxPrice: "" });
  const [notice, setNotice] = useState("");
  const navigate = useNavigate();
  async function loadEvents(filters = query) {
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([,v]) => v !== ""));
      const { data } = await api.get("/events/search", { params });
      setEvents(data.data || []);
    } catch (e) { setNotice(e.response?.data?.message || "Unable to load events."); }
  }
  useEffect(() => { loadEvents(); }, []);
  function saveSession(data) {
    localStorage.setItem("evently_token", data.token);
    localStorage.setItem("evently_user", JSON.stringify(data.user));
    setUser(data.user); setNotice("You're signed in."); navigate("/");
  }
  function logout() { localStorage.removeItem("evently_token"); localStorage.removeItem("evently_user"); setUser(null); navigate("/"); }
  async function book(event) {
    if (!user) return navigate("/login");
    const raw = window.prompt("How many tickets would you like to book?", "1");
    if (raw === null) return;
    const tickets = Number(raw);
    try {
      const { data } = await api.post(`/events/${event._id}/book`, { tickets });
      setNotice(`Booking confirmed — ${data.data.tickets} ticket(s), ${money(data.data.totalPrice)}.`);
      loadEvents();
    } catch (e) { setNotice(e.response?.data?.message || "Booking failed."); }
  }
  return <div className="min-h-screen">
    <header className="topbar"><div className="shell nav"><Link to="/" className="brand"><span className="brand-mark">e</span> evently<span className="brand-dot">.</span></Link><nav><NavLink to="/">Discover</NavLink>{user && <NavLink to="/bookings">My bookings</NavLink>}{user?.role === "admin" && <NavLink to="/admin">Manage events</NavLink>}</nav><div className="nav-actions">{user ? <><span className="welcome"><UserRound size={15}/> {user.name}</span><button className="icon-btn" onClick={logout} title="Sign out"><LogOut size={17}/></button></> : <><Link className="nav-login" to="/login">Log in</Link><Link className="btn btn-small" to="/register">Get started <ArrowUpRight size={15}/></Link></>}</div></div></header>
    <main className="shell main"><Routes>
      <Route path="/" element={<><section className="hero"><div className="hero-copy"><span className="eyebrow"><span className="pulse"/> YOUR CITY. YOUR MOMENT.</span><h1>Make room for<br/><em>something</em> unforgettable.</h1><p>From live music to big ideas, find the experiences worth stepping out for.</p><a href="#discover" className="btn">Explore events <ArrowUpRight size={17}/></a></div><div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="hero-ticket"><span>ADMIT ONE</span><strong>YOUR<br/>NEXT<br/><i>STORY.</i></strong><div className="ticket-foot"><span>EVENTLY / 2026</span><span>✳</span></div></div><div className="float-chip chip-top">✦ LIVE EXPERIENCES</div><div className="float-chip chip-bottom">GOOD TIMES AHEAD ↗</div></div></section>
      <section id="discover" className="discover"><div className="section-heading"><div><span className="eyebrow">THE GOOD STUFF</span><h2>Find your <em>next thing.</em></h2></div><span className="result-count">{events.length} upcoming events</span></div>
      <form className="filters" onSubmit={e => {e.preventDefault();loadEvents();}}><label className="search-field"><Search size={18}/><input placeholder="Search events..." value={query.q} onChange={e=>setQuery({...query,q:e.target.value})}/></label><select value={query.category} onChange={e=>setQuery({...query,category:e.target.value})}><option value="">All categories</option>{["concert","conference","sports","theatre","workshop","other"].map(v=><option key={v}>{v}</option>)}</select><input placeholder="Venue" value={query.venue} onChange={e=>setQuery({...query,venue:e.target.value})}/><input aria-label="From date" type="date" value={query.from} onChange={e=>setQuery({...query,from:e.target.value})}/><input aria-label="To date" type="date" value={query.to} onChange={e=>setQuery({...query,to:e.target.value})}/><input aria-label="Minimum price" type="number" min="0" placeholder="Min ₹" value={query.minPrice} onChange={e=>setQuery({...query,minPrice:e.target.value})}/><input aria-label="Maximum price" type="number" min="0" placeholder="Max ₹" value={query.maxPrice} onChange={e=>setQuery({...query,maxPrice:e.target.value})}/><button className="btn btn-small" type="submit">Search <ArrowUpRight size={15}/></button></form>
      <div className="event-grid">{events.map(event=><article className="event-card" key={event._id}><div className="event-visual"><span className="category-tag">{event.category}</span><span className="visual-symbol">{({concert:"♫",conference:"✳",sports:"◎",theatre:"✧",workshop:"⌘"})[event.category] || "✦"}</span><span className="event-code">{event.eventCode}</span></div><div className="event-info"><div className="event-date"><CalendarDays size={14}/>{new Date(event.dateTime).toLocaleString("en-IN",{day:"numeric",month:"short",year:"numeric",hour:"numeric",minute:"2-digit"})}</div><h3>{event.name}</h3><p className="event-place"><MapPin size={15}/>{event.venue}</p><div className="event-bottom"><div><strong>{money(event.ticketPrice)}</strong><small>{event.seatsAvailable} seats left</small></div><button className="round-arrow" disabled={!event.seatsAvailable || new Date(event.dateTime)<=new Date()} onClick={()=>book(event)} aria-label="Book tickets"><ArrowUpRight size={19}/></button></div></div></article>)}</div>
      {events.length===0 && <div className="empty"><CalendarDays size={30}/><h3>No events found</h3><p>Try changing your filters or check back soon.</p></div>}
      </section></>}/>
      <Route path="/login" element={<AuthPage mode="login" onSuccess={saveSession}/>}/>
      <Route path="/register" element={<AuthPage mode="register" onSuccess={saveSession}/>}/>
      <Route path="/bookings" element={<Bookings user={user} setNotice={setNotice}/>}/>
      <Route path="/admin" element={<Admin user={user} setNotice={setNotice} refresh={()=>loadEvents()} events={events}/>}/>
    </Routes>{notice && <div className="toast" role="status"><CheckCircle2 size={17}/>{notice}<button onClick={()=>setNotice("")}><X size={15}/></button></div>}</main>
    <footer className="footer"><div className="shell footer-inner"><Link to="/" className="brand"><span className="brand-mark">e</span> evently<span className="brand-dot">.</span></Link><span>Find your people. Find your moment.</span><span>© 2026 EVENTLY</span></div></footer>
  </div>;
}
function AuthPage({mode,onSuccess}) {
  const [form,setForm]=useState({name:"",email:"",password:""}); const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
  async function submit(e){e.preventDefault();setBusy(true);setError("");try{const {data}=await api.post(`/auth/${mode}`,form);onSuccess(data.data);}catch(e){setError(e.response?.data?.message||"Something went wrong.");}finally{setBusy(false);}}
  return <section className="auth-wrap"><div className="auth-card"><span className="eyebrow">WELCOME TO EVENTLY</span><h1>{mode==="login"?"Good to see you.":"Your next story starts here."}</h1><p>{mode==="login"?"Sign in to manage your bookings.":"Create an account and find your next experience."}</p><form onSubmit={submit}>{mode==="register"&&<label>Full name<input required minLength="2" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Your name"/></label>}<label>Email address<input required type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="you@example.com"/></label><label>Password<input required minLength="8" type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="At least 8 characters"/></label>{error&&<p className="form-error">{error}</p>}<button className="btn btn-full" disabled={busy}>{busy?"Please wait...":mode==="login"?"Sign in":"Create account"} <ArrowUpRight size={16}/></button></form><p className="auth-switch">{mode==="login"?"New to Evently?":"Already have an account?"} <Link to={mode==="login"?"/register":"/login"}>{mode==="login"?"Create an account":"Sign in"}</Link></p></div></section>;
}
function Bookings({user,setNotice}) {
 const [items,setItems]=useState([]); const [error,setError]=useState("");
 useEffect(()=>{if(user)api.get("/bookings/me").then(r=>setItems(r.data.data)).catch(e=>setError(e.response?.data?.message||"Could not load bookings."));},[user]);
 async function cancel(id){try{await api.post(`/bookings/${id}/cancel`);setItems(items.map(b=>b._id===id?{...b,status:"cancelled"}:b));setNotice("Booking cancelled. Seats have been returned.");}catch(e){setError(e.response?.data?.message||"Cancellation failed.");}}
 if(!user)return <LoginPrompt/>;
 return <section className="page-section"><span className="eyebrow">YOUR PLANS</span><h1 className="page-title">My <em>bookings.</em></h1>{error&&<p className="form-error">{error}</p>}<div className="booking-list">{items.map(b=><article className="booking-row" key={b._id}><div className="booking-icon"><Ticket size={22}/></div><div className="booking-main"><h3>{b.event?.name||"Event"}</h3><p>{b.event?.venue} · {b.tickets} ticket(s) · {new Date(b.bookedAt).toLocaleDateString()}</p></div><div className="booking-price"><strong>{money(b.totalPrice)}</strong><span className={b.status==="confirmed"?"status-live":"status-muted"}>{b.status}</span></div>{b.status==="confirmed"&&b.event?.dateTime&&new Date(b.event.dateTime)>new Date()&&<button className="btn btn-ghost" onClick={()=>cancel(b._id)}>Cancel</button>}</article>)}{items.length===0&&<div className="empty"><Ticket size={30}/><h3>No bookings yet</h3><p>Your next great experience is waiting.</p><Link to="/" className="btn">Explore events</Link></div>}</div></section>;
}
function LoginPrompt(){return <div className="empty"><UserRound size={30}/><h3>Sign in to view bookings</h3><Link className="btn" to="/login">Log in</Link></div>}
function Admin({user,setNotice,refresh}) {
 const [form,setForm]=useState({eventCode:"",name:"",venue:"",category:"concert",dateTime:"",ticketPrice:"",seatsAvailable:""}); const [error,setError]=useState("");
 if(!user)return <LoginPrompt/>; if(user.role!=="admin")return <div className="empty"><ShieldCheck/><h3>Administrator access required</h3></div>;
 async function submit(e){e.preventDefault();setError("");try{const payload={...form,ticketPrice:Number(form.ticketPrice),seatsAvailable:Number(form.seatsAvailable),dateTime:new Date(form.dateTime).toISOString()};if(editing) await api.put(`/events/${editing}`,payload); else await api.post("/events",payload);setForm(blank);setEditing(null);setNotice(editing?"Event updated successfully.":"Event created successfully.");refresh();}catch(e){setError(e.response?.data?.message||"Could not save event.");}}\n function startEdit(event){setEditing(event._id);setForm({...event,dateTime:new Date(event.dateTime).toISOString().slice(0,16)});window.scrollTo({top:0,behavior:"smooth"});}\n async function removeEvent(id){if(!window.confirm("Delete this event? This is allowed only when it has no confirmed bookings."))return;try{await api.delete(`/events/${id}`);setNotice("Event deleted.");refresh();}catch(e){setError(e.response?.data?.message||"Could not delete event.");}}\n async function addSeats(id){const raw=window.prompt("How many seats should be added?","50");if(raw===null)return;const seats=Number(raw);try{await api.post(`/events/${id}/add-seats`,{seats});setNotice("Event capacity updated.");refresh();}catch(e){setError(e.response?.data?.message||"Could not add seats.");}}
 return <section className="page-section"><span className="eyebrow">ADMIN STUDIO</span><h1 className="page-title">{editing?"Update an":"Create an"} <em>event.</em></h1><form className="admin-form" onSubmit={submit}>{[["eventCode","Event code","text"],["name","Event name","text"],["venue","Venue","text"],["dateTime","Date and time","datetime-local"],["ticketPrice","Ticket price (₹)","number"],["seatsAvailable","Available seats","number"]].map(([key,label,type])=><label key={key}>{label}<input required type={type} min={type==="number"?"0":undefined} step={key==="ticketPrice"?"0.01":key==="seatsAvailable"?"1":undefined} value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})}/></label>)}<label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{["concert","conference","sports","theatre","workshop","other"].map(v=><option key={v}>{v}</option>)}</select></label>{error&&<p className="form-error">{error}</p>}<div className="admin-actions"><button className="btn">{editing?"Save changes":"Publish event"} <Plus size={16}/></button>{editing&&<button type="button" className="btn btn-ghost" onClick={()=>{setEditing(null);setForm(blank);}}>Stop editing</button>}</div></form><p className="admin-note">Manage existing events and capacity below.</p><div className="admin-events">{events.map(event=><article className="admin-event" key={event._id}><div><strong>{event.name}</strong><small>{event.eventCode} · {event.venue} · {event.seatsAvailable} seats</small></div><div className="admin-event-actions"><button className="btn btn-ghost" onClick={()=>startEdit(event)}>Edit</button><button className="btn btn-ghost" onClick={()=>addSeats(event._id)}>Add seats</button><button className="btn btn-danger" onClick={()=>removeEvent(event._id)}>Delete</button></div></article>)}</div></section>;
}
export default App;