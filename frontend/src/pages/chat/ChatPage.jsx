import React, { useState, useEffect, useRef, useCallback } from "react";
import { chatAPI } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

/* ─── Icons ─────────────────────────────────────────── */
const Ic = {
  send:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>,
  image:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>,
  mic:     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>,
  micStop: <svg viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2"><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/></svg>,
  pin:     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>,
  attach:  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>,
  back:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>,
  trash:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>,
  close:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  edit:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
  check:   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>,
  dots:    <svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>,
};

const fmtTime = d => new Date(d).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"});
const fmtDate = d => {
  const date = new Date(d);
  const today = new Date();
  const diff = Math.floor((today - date) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return date.toLocaleDateString();
};
const initials = n => n?.split(" ").map(w=>w[0]).join("").toUpperCase().slice(0,2) || "?";

function lastActiveLabel(lastSeen) {
  if (!lastSeen) return "Offline";
  const diff = Math.floor((Date.now() - new Date(lastSeen)) / 1000);
  if (diff < 60) return "Active now";
  if (diff < 3600) return `Last active ${Math.floor(diff/60)}m ago`;
  if (diff < 86400) return `Last active ${Math.floor(diff/3600)}h ago`;
  return `Last active ${Math.floor(diff/86400)}d ago`;
}

function isOnline(lastSeen) {
  if (!lastSeen) return false;
  return (Date.now() - new Date(lastSeen)) < 5 * 60 * 1000; // within 5 min
}

/* ─── Avatar ─────────────────────────────────────────── */
function Avatar({ user, size=40, online=false }) {
  const [err, setErr] = useState(false);
  const url = user?.profilePicture?.secure_url;
  return (
    <div style={{position:"relative",flexShrink:0}}>
      {url && !err
        ? <img src={url} alt={user?.userName} onError={()=>setErr(true)}
            style={{width:size,height:size,borderRadius:"50%",objectFit:"cover",border:"2px solid var(--border)"}} />
        : <div style={{width:size,height:size,borderRadius:"50%",background:"var(--accent)",color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,fontSize:size*0.36}}>
            {initials(user?.userName)}
          </div>
      }
      {online && <div style={{position:"absolute",bottom:1,right:1,width:10,height:10,borderRadius:"50%",background:"#22c55e",border:"2px solid var(--bg-card)"}} />}
    </div>
  );
}

/* ─── Image Preview Modal ────────────────────────────── */
function ImagePreview({ src, onClose }) {
  useEffect(() => {
    const h = e => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [onClose]);
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.92)",zIndex:9999,display:"flex",alignItems:"center",justifyContent:"center"}}
      onClick={onClose}>
      <button onClick={onClose} style={{position:"absolute",top:20,right:20,background:"rgba(255,255,255,.15)",border:"none",borderRadius:"50%",width:40,height:40,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",color:"#fff"}}>
        <span style={{width:18,height:18}}>{Ic.close}</span>
      </button>
      <img src={src} alt="preview" onClick={e=>e.stopPropagation()}
        style={{maxWidth:"90vw",maxHeight:"90vh",borderRadius:12,objectFit:"contain",boxShadow:"0 20px 60px rgba(0,0,0,.5)"}} />
    </div>
  );
}

/* ─── Delete Confirm Modal ───────────────────────────── */
function DeleteModal({ title, body, onConfirm, onCancel }) {
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.6)",zIndex:9000,display:"flex",alignItems:"center",justifyContent:"center"}}>
      <div style={{background:"var(--bg-card)",borderRadius:16,padding:28,maxWidth:340,width:"90%",border:"1px solid var(--border)"}}>
        <div style={{fontSize:17,fontWeight:700,marginBottom:8}}>{title}</div>
        <div style={{fontSize:14,color:"var(--text-3)",marginBottom:24}}>{body}</div>
        <div style={{display:"flex",gap:10}}>
          <button onClick={onCancel} style={{flex:1,padding:"10px 0",borderRadius:8,border:"1px solid var(--border)",background:"none",color:"var(--text-1)",cursor:"pointer",fontWeight:600}}>Cancel</button>
          <button onClick={onConfirm} style={{flex:1,padding:"10px 0",borderRadius:8,border:"none",background:"#ef4444",color:"#fff",cursor:"pointer",fontWeight:600}}>Delete</button>
        </div>
      </div>
    </div>
  );
}

/* ─── Chat List Item ─────────────────────────────────── */
function ChatListItem({ chat, currentUserId, isActive, onClick }) {
  const other = chat.participants?.find(p => p._id !== currentUserId) || chat.participants?.[0];
  const lastMsg = chat.lastMessage;
  const online = isOnline(other?.lastSeen);
  let preview = "";
  if (lastMsg) {
    if (lastMsg.type === "image") preview = "[Photo]";
    else if (lastMsg.type === "voice") preview = "[Voice message]";
    else if (lastMsg.type === "location") preview = "[Location]";
    else preview = lastMsg.content || "";
  }
  // unread = use unreadCount from server OR fallback to local check
  const isUnread = (chat.unreadCount > 0) || 
    (lastMsg && lastMsg.sender !== currentUserId && lastMsg.sender?._id !== currentUserId && !lastMsg.isRead);
  return (
    <div onClick={onClick}
      style={{display:"flex",alignItems:"center",gap:12,padding:"12px 16px",cursor:"pointer",
        background:isActive?"var(--accent-glow)":"transparent",
        borderBottom:"1px solid var(--border)",transition:"background .12s",
        borderLeft:`3px solid ${isActive?"var(--accent)":"transparent"}`,
      }}
      onMouseEnter={e=>{ if (!isActive) e.currentTarget.style.background="var(--bg-hover)"; }}
      onMouseLeave={e=>{ if (!isActive) e.currentTarget.style.background=isActive?"var(--accent-glow)":"transparent"; }}>
      <Avatar user={other} size={46} online={online} />
      <div style={{flex:1,minWidth:0}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:4}}>
          <div style={{fontWeight:isUnread?700:600,fontSize:14,color:"var(--text-1)",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{other?.userName || "Unknown"}</div>
          <div style={{fontSize:11,color:"var(--text-4)",flexShrink:0}}>{lastMsg ? fmtTime(lastMsg.createdAt || chat.lastMessageAt) : ""}</div>
        </div>
        <div style={{fontSize:12,color:online?"#22c55e":"var(--text-4)",marginTop:1}}>
          {online ? <span style={{display:"inline-flex",alignItems:"center",gap:4}}><span style={{width:8,height:8,borderRadius:"50%",background:"#22c55e",display:"inline-block"}}></span>Online</span> : lastActiveLabel(other?.lastSeen)}
        </div>
        <div style={{display:"flex",alignItems:"center",gap:4,marginTop:2}}>
          <div style={{
            fontSize:13,
            color:isUnread?"var(--text-1)":"var(--text-3)",
            fontWeight:isUnread?700:400,
            whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",
            flex:1,
            opacity: isUnread ? 1 : 0.7,
          }}>
            {preview}
          </div>
          {isUnread && (
            <div style={{width:9,height:9,borderRadius:"50%",background:"var(--accent)",flexShrink:0}} />
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── Message Bubble ─────────────────────────────────── */
function MsgBubble({ msg, isMine, onAction, onImageClick }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  useEffect(() => {
    const h = e => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  if (msg.isDeleted) return (
    <div style={{display:"flex",justifyContent:isMine?"flex-end":"flex-start",marginBottom:4}}>
      <div style={{padding:"8px 14px",borderRadius:18,background:"var(--bg-input)",color:"var(--text-4)",fontSize:13,fontStyle:"italic",display:"flex",alignItems:"center",gap:6}}>
        <span style={{width:12,height:12}}>{Ic.trash}</span> Message deleted
      </div>
    </div>
  );

  return (
    <div style={{display:"flex",flexDirection:"column",alignItems:isMine?"flex-end":"flex-start",marginBottom:6}}>
      <div style={{display:"flex",alignItems:"flex-end",gap:6,flexDirection:isMine?"row-reverse":"row",maxWidth:"72%"}}>
        <div style={{position:"relative"}} ref={menuRef}>
          <div
            style={{
              padding:"9px 13px",
              borderRadius:isMine?"18px 18px 4px 18px":"18px 18px 18px 4px",
              background:isMine?"var(--accent)":"var(--bg-card)",
              color:isMine?"#fff":"var(--text-1)",
              fontSize:14,lineHeight:1.5,wordBreak:"break-word",cursor:"pointer",
              border: isMine?"none":"1px solid var(--border)",
              boxShadow:"0 1px 4px rgba(0,0,0,.08)",
            }}
            onDoubleClick={() => setMenuOpen(v=>!v)}>
            {msg.type === "image" && msg.mediaUrl && (
              <img src={msg.mediaUrl} alt="img"
                onClick={() => onImageClick?.(msg.mediaUrl)}
                style={{maxWidth:220,maxHeight:180,borderRadius:10,display:"block",marginBottom:msg.content?6:0,cursor:"zoom-in"}} />
            )}
            {msg.type === "voice" && msg.mediaUrl && (
              <audio controls src={msg.mediaUrl} style={{maxWidth:220,height:36}} />
            )}
            {msg.type === "location" && msg.location && (
              <a href={`https://maps.google.com/?q=${msg.location.latitude},${msg.location.longitude}`}
                target="_blank" rel="noopener noreferrer"
                style={{display:"flex",alignItems:"center",gap:6,color:isMine?"#fff":"var(--accent)",textDecoration:"none",fontSize:13}}>
                <span style={{width:14,height:14}}>{Ic.pin}</span>
                {msg.location.address || `${msg.location.latitude?.toFixed(4)}, ${msg.location.longitude?.toFixed(4)}`}
              </a>
            )}
            {msg.content && <span>{msg.content}</span>}
            {msg.editedAt && <span style={{fontSize:10,opacity:.6,marginLeft:6}}>(edited)</span>}
          </div>

          {menuOpen && (
            <div style={{position:"absolute",top:"100%",right:isMine?0:"auto",left:isMine?"auto":0,zIndex:500,background:"var(--bg-card)",border:"1px solid var(--border)",borderRadius:10,boxShadow:"0 8px 24px rgba(0,0,0,.18)",minWidth:160,overflow:"hidden",padding:"4px 0"}}>
              {isMine && msg.type === "text" && (
                <button onClick={()=>{onAction("edit",msg);setMenuOpen(false);}} style={{display:"flex",alignItems:"center",gap:8,width:"100%",padding:"8px 14px",background:"none",border:"none",cursor:"pointer",fontSize:13,color:"var(--accent)",textAlign:"left"}}>
                  <span style={{width:14,height:14}}>{Ic.edit}</span> Edit
                </button>
              )}
              {isMine && (
                <button onClick={()=>{onAction("delete",msg);setMenuOpen(false);}} style={{display:"flex",alignItems:"center",gap:8,width:"100%",padding:"8px 14px",background:"none",border:"none",cursor:"pointer",fontSize:13,color:"#ef4444",textAlign:"left"}}>
                  <span style={{width:14,height:14}}>{Ic.trash}</span> Delete
                </button>
              )}
              <button onClick={()=>setMenuOpen(false)} style={{display:"flex",alignItems:"center",gap:8,width:"100%",padding:"8px 14px",background:"none",border:"none",cursor:"pointer",fontSize:13,color:"var(--text-3)",textAlign:"left"}}>
                <span style={{width:14,height:14}}>{Ic.close}</span> Close
              </button>
            </div>
          )}
        </div>
      </div>
      <div style={{fontSize:11,color:"var(--text-4)",marginTop:2,marginLeft:isMine?0:6,marginRight:isMine?6:0,display:"flex",alignItems:"center",gap:4}}>
        {fmtTime(msg.createdAt)}
        {isMine && <span style={{width:12,height:12,display:"flex",color:msg.isRead?"var(--accent)":"var(--text-4)"}}>{Ic.check}</span>}
      </div>
    </div>
  );
}

/* ─── Main ChatPage ──────────────────────────────────── */
export default function ChatPage() {
  const { user } = useAuth();
  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [msgLoading, setMsgLoading] = useState(false);
  const [editMsg, setEditMsg] = useState(null);
  const [previewImg, setPreviewImg] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showMobileList, setShowMobileList] = useState(true);
  // Voice recording
  const [recording, setRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const mediaRecorder = useRef(null);
  const audioChunks = useRef([]);
  const recordTimer = useRef(null);

  const bottomRef = useRef(null);
  const fileRef = useRef(null);
  const inputRef = useRef(null);

  const sortedChats = [...chats].sort((a,b) => new Date(b.lastMessageAt||0) - new Date(a.lastMessageAt||0));

  useEffect(() => {
    chatAPI.getAll().then(r => {
      setChats(r.data?.data || r.data?.date || []);
      setLoading(false);
    }).catch(()=>setLoading(false));
  }, []);

  const loadMessages = useCallback(async (chatId) => {
    setMsgLoading(true);
    try {
      const r = await chatAPI.getMsgs(chatId, { limit: 50 });
      const msgs = r.data?.data?.messages || r.data?.date?.messages || [];
      setMessages(msgs);
      setTimeout(() => bottomRef.current?.scrollIntoView({behavior:"smooth"}), 100);
    } catch {}
    setMsgLoading(false);
  }, []);

  const openChat = (chat) => {
    setActiveChat(chat);
    setShowMobileList(false);
    loadMessages(chat._id);
  };

  const sendMessage = async () => {
    if (!text.trim() && !editMsg) return;
    if (!activeChat) return;
    setSending(true);
    try {
      if (editMsg) {
        await chatAPI.editMsg(editMsg._id, { content: text });
        setMessages(ms => ms.map(m => m._id === editMsg._id ? {...m, content: text, editedAt: new Date()} : m));
        setEditMsg(null);
      } else {
        const fd = new FormData();
        fd.append("chatId", activeChat._id);
        fd.append("content", text);
        fd.append("type", "text");
        const r = await chatAPI.sendMsg(fd);
        const newMsg = r.data?.data || r.data?.date;
        if (newMsg) setMessages(ms => [...ms, newMsg]);
        setChats(cs => cs.map(c => c._id === activeChat._id ? {...c, lastMessage: newMsg, lastMessageAt: new Date()} : c));
      }
      setText("");
      setTimeout(() => bottomRef.current?.scrollIntoView({behavior:"smooth"}), 100);
    } catch(e) { console.error(e); }
    setSending(false);
  };

  const sendImage = async (file) => {
    if (!file || !activeChat) return;
    setSending(true);
    try {
      const fd = new FormData();
      fd.append("chatId", activeChat._id);
      fd.append("type", "image");
      fd.append("media", file);
      const r = await chatAPI.sendMsg(fd);
      const newMsg = r.data?.data || r.data?.date;
      if (newMsg) setMessages(ms => [...ms, newMsg]);
      setChats(cs => cs.map(c => c._id === activeChat._id ? {...c, lastMessage: newMsg, lastMessageAt: new Date()} : c));
      setTimeout(() => bottomRef.current?.scrollIntoView({behavior:"smooth"}), 100);
    } catch(e) { console.error(e); }
    setSending(false);
  };

  // Voice recording
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      audioChunks.current = [];
      mr.ondataavailable = e => { if (e.data.size > 0) audioChunks.current.push(e.data); };
      mr.onstop = async () => {
        const blob = new Blob(audioChunks.current, { type: "audio/webm" });
        stream.getTracks().forEach(t => t.stop());
        await sendVoice(blob);
      };
      mr.start();
      mediaRecorder.current = mr;
      setRecording(true);
      setRecordSec(0);
      recordTimer.current = setInterval(() => setRecordSec(s => s + 1), 1000);
    } catch (e) {
      alert("Microphone access denied or not available.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorder.current && mediaRecorder.current.state !== "inactive") {
      mediaRecorder.current.stop();
    }
    clearInterval(recordTimer.current);
    setRecording(false);
    setRecordSec(0);
  };

  const sendVoice = async (blob) => {
    if (!activeChat) return;
    setSending(true);
    try {
      const fd = new FormData();
      fd.append("chatId", activeChat._id);
      fd.append("type", "voice");
      fd.append("media", blob, "voice.webm");
      const r = await chatAPI.sendMsg(fd);
      const newMsg = r.data?.data || r.data?.date;
      if (newMsg) setMessages(ms => [...ms, newMsg]);
      setChats(cs => cs.map(c => c._id === activeChat._id ? {...c, lastMessage: newMsg, lastMessageAt: new Date()} : c));
      setTimeout(() => bottomRef.current?.scrollIntoView({behavior:"smooth"}), 100);
    } catch(e) { console.error(e); }
    setSending(false);
  };

  // Location sharing
  const sendLocation = async () => {
    if (!activeChat) return;
    if (!navigator.geolocation) { alert("Geolocation not supported by your browser."); return; }
    navigator.geolocation.getCurrentPosition(async (pos) => {
      setSending(true);
      try {
        await chatAPI.sendLocation({
          chatId: activeChat._id,
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
        await loadMessages(activeChat._id);
      } catch(e) { console.error(e); }
      setSending(false);
    }, () => alert("Unable to get your location. Please allow location access."));
  };

  const handleAction = async (action, msg) => {
    if (action === "edit") { setEditMsg(msg); setText(msg.content); inputRef.current?.focus(); return; }
    if (action === "delete") {
      try {
        await chatAPI.deleteMsg(msg._id);
        setMessages(ms => ms.map(m => m._id === msg._id ? {...m, isDeleted: true, content: ""} : m));
      } catch {}
    }
  };

  const deleteChat = async () => {
    try {
      await chatAPI.deleteChat(activeChat._id);
      setChats(cs => cs.filter(c => c._id !== activeChat._id));
      setActiveChat(null); setMessages([]);
      setShowDeleteModal(false); setShowMobileList(true);
    } catch {}
  };

  const otherUser = activeChat?.participants?.find(p => p._id !== user?._id) || activeChat?.participants?.[0];
  const otherOnline = isOnline(otherUser?.lastSeen);

  // Group messages by date
  const groupedMessages = [];
  let lastDate = null;
  for (const msg of messages) {
    const d = fmtDate(msg.createdAt);
    if (d !== lastDate) { groupedMessages.push({type:"date",label:d}); lastDate = d; }
    groupedMessages.push({type:"msg",msg});
  }

  const fmtRecordSec = s => `${Math.floor(s/60).toString().padStart(2,"0")}:${(s%60).toString().padStart(2,"0")}`;

  return (
    <div style={{display:"flex",height:"calc(100vh - 64px)",overflow:"hidden",background:"var(--bg)",borderRadius:12,border:"1px solid var(--border)"}}>
      {previewImg && <ImagePreview src={previewImg} onClose={()=>setPreviewImg(null)} />}
      {showDeleteModal && <DeleteModal title="Delete Chat?" body="All messages in this conversation will be permanently deleted." onConfirm={deleteChat} onCancel={()=>setShowDeleteModal(false)} />}

      {/* ── Chat List ─────────────────────────── */}
      <div style={{width:300,minWidth:260,borderRight:"1px solid var(--border)",display:"flex",flexDirection:"column",background:"var(--bg-card)"}}>
        <div style={{padding:"16px 16px 12px",borderBottom:"1px solid var(--border)"}}>
          <div style={{fontWeight:700,fontSize:17,color:"var(--text-1)"}}>Messages</div>
          <div style={{fontSize:12,color:"var(--text-3)",marginTop:2}}>{chats.length} conversations</div>
        </div>
        <div style={{flex:1,overflowY:"auto"}}>
          {loading
            ? <div style={{padding:24,textAlign:"center",color:"var(--text-3)"}}>Loading...</div>
            : sortedChats.length === 0
              ? <div style={{padding:48,textAlign:"center",color:"var(--text-3)"}}>No conversations yet</div>
              : sortedChats.map(chat => (
                <ChatListItem key={chat._id} chat={chat} currentUserId={user?._id}
                  isActive={activeChat?._id === chat._id} onClick={() => openChat(chat)} />
              ))
          }
        </div>
      </div>

      {/* ── Message Area ─────────────────────── */}
      <div style={{flex:1,display:"flex",flexDirection:"column",background:"var(--bg)"}}>
        {!activeChat ? (
          <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:12,color:"var(--text-3)"}}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{width:56,height:56,opacity:.3}}>
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
            <div style={{fontSize:16,fontWeight:600}}>Select a conversation</div>
            <div style={{fontSize:13}}>Choose a chat from the left to start messaging</div>
          </div>
        ) : (
          <>
            {/* Header */}
            <div style={{display:"flex",alignItems:"center",gap:12,padding:"12px 18px",borderBottom:"1px solid var(--border)",background:"var(--bg-card)"}}>
              <Avatar user={otherUser} size={42} online={otherOnline} />
              <div style={{flex:1}}>
                <div style={{fontWeight:700,fontSize:15,color:"var(--text-1)"}}>{otherUser?.userName}</div>
                <div style={{fontSize:12,color:otherOnline?"#22c55e":"var(--text-3)"}}>
                  {otherOnline ? "Online" : lastActiveLabel(otherUser?.lastSeen)}
                </div>
              </div>
              <button onClick={()=>setShowDeleteModal(true)}
                style={{background:"none",border:"1px solid rgba(239,68,68,.3)",borderRadius:8,padding:"6px 12px",cursor:"pointer",color:"#ef4444",fontSize:13,display:"flex",alignItems:"center",gap:6}}>
                <span style={{width:14,height:14}}>{Ic.trash}</span> Delete
              </button>
            </div>

            {/* Messages */}
            <div style={{flex:1,overflowY:"auto",padding:"16px 20px",display:"flex",flexDirection:"column",gap:2}}>
              {msgLoading
                ? <div style={{textAlign:"center",padding:24,color:"var(--text-3)"}}>Loading messages...</div>
                : groupedMessages.map((item, i) =>
                    item.type === "date"
                      ? <div key={`d-${i}`} style={{textAlign:"center",margin:"12px 0",fontSize:11,color:"var(--text-4)",background:"var(--bg-card)",display:"inline-block",padding:"3px 12px",borderRadius:20,alignSelf:"center",border:"1px solid var(--border)"}}>
                          {item.label}
                        </div>
                      : <MsgBubble key={item.msg._id} msg={item.msg}
                          isMine={item.msg.sender?._id === user?._id || item.msg.sender === user?._id}
                          onAction={handleAction} onImageClick={setPreviewImg} />
                  )
              }
              {messages.length === 0 && !msgLoading && (
                <div style={{textAlign:"center",padding:48,color:"var(--text-3)"}}>No messages yet. Say hello!</div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Edit indicator */}
            {editMsg && (
              <div style={{padding:"6px 18px",background:"var(--accent-glow)",borderTop:"1px solid var(--border)",display:"flex",alignItems:"center",justifyContent:"space-between",fontSize:13}}>
                <span style={{color:"var(--accent)"}}>Editing message</span>
                <button onClick={()=>{setEditMsg(null);setText("");}} style={{background:"none",border:"none",cursor:"pointer",color:"var(--text-3)"}}>
                  <span style={{width:14,height:14}}>{Ic.close}</span>
                </button>
              </div>
            )}

            {/* Recording indicator */}
            {recording && (
              <div style={{padding:"8px 18px",background:"rgba(239,68,68,.1)",borderTop:"1px solid rgba(239,68,68,.2)",display:"flex",alignItems:"center",gap:10,fontSize:13}}>
                <div style={{width:8,height:8,borderRadius:"50%",background:"#ef4444",animation:"pulse 1s infinite"}} />
                <span style={{color:"#ef4444",fontWeight:600}}>Recording {fmtRecordSec(recordSec)}</span>
                <button onClick={stopRecording} style={{marginLeft:"auto",background:"#ef4444",color:"#fff",border:"none",borderRadius:8,padding:"4px 12px",cursor:"pointer",fontSize:12,fontWeight:600}}>
                  Stop & Send
                </button>
              </div>
            )}

            {/* Input Bar */}
            <div style={{padding:"10px 14px",borderTop:"1px solid var(--border)",background:"var(--bg-card)",display:"flex",alignItems:"center",gap:8}}>
              <input type="file" accept="image/*" ref={fileRef} style={{display:"none"}} onChange={e=>{if(e.target.files[0]) sendImage(e.target.files[0]);}} />

              {/* Image button */}
              <button onClick={()=>fileRef.current?.click()} title="Send Image"
                style={{background:"none",border:"none",cursor:"pointer",color:"var(--text-3)",padding:6,borderRadius:8,display:"flex",alignItems:"center",transition:"color .15s"}}
                onMouseEnter={e=>e.currentTarget.style.color="var(--accent)"}
                onMouseLeave={e=>e.currentTarget.style.color="var(--text-3)"}>
                <span style={{width:20,height:20}}>{Ic.image}</span>
              </button>

              {/* Location button */}
              <button onClick={sendLocation} title="Share Location"
                style={{background:"none",border:"none",cursor:"pointer",color:"var(--text-3)",padding:6,borderRadius:8,display:"flex",alignItems:"center",transition:"color .15s"}}
                onMouseEnter={e=>e.currentTarget.style.color="#22c55e"}
                onMouseLeave={e=>e.currentTarget.style.color="var(--text-3)"}>
                <span style={{width:20,height:20}}>{Ic.pin}</span>
              </button>

              {/* Voice button */}
              <button onClick={recording ? stopRecording : startRecording} title={recording?"Stop Recording":"Record Voice"}
                style={{background:"none",border:"none",cursor:"pointer",color:recording?"#ef4444":"var(--text-3)",padding:6,borderRadius:8,display:"flex",alignItems:"center",transition:"color .15s"}}
                onMouseEnter={e=>{ if (!recording) e.currentTarget.style.color="var(--accent)"; }}
                onMouseLeave={e=>{ if (!recording) e.currentTarget.style.color="var(--text-3)"; }}>
                <span style={{width:20,height:20}}>{recording ? Ic.micStop : Ic.mic}</span>
              </button>

              {/* Text input */}
              <div style={{flex:1,background:"var(--bg-input)",border:"1px solid var(--border)",borderRadius:24,padding:"8px 16px",display:"flex",alignItems:"center"}}>
                <input ref={inputRef} value={text} onChange={e=>setText(e.target.value)}
                  onKeyDown={e=>{ if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendMessage();} }}
                  placeholder="Type a message..."
                  style={{flex:1,background:"none",border:"none",outline:"none",color:"var(--text-1)",fontSize:14}} />
              </div>

              {/* Send */}
              <button onClick={sendMessage} disabled={sending || !text.trim()}
                style={{width:42,height:42,borderRadius:"50%",
                  background: text.trim() ? "var(--accent)" : "var(--border)",
                  border:"none",cursor:text.trim()?"pointer":"default",
                  display:"flex",alignItems:"center",justifyContent:"center",transition:"background .2s",color:"#fff",flexShrink:0}}>
                {sending
                  ? <span className="spinner" style={{width:16,height:16}} />
                  : <span style={{width:18,height:18,marginLeft:2}}>{Ic.send}</span>
                }
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
