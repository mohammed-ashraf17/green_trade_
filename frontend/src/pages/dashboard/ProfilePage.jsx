import React, { useState, useEffect } from "react";
import { profileAPI } from "../../services/api";
import { useLang, TR } from "../../context/LanguageContext";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";

const EditIcon   = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>;
const CameraIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>;
const SunIcon    = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>;
const MoonIcon   = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>;
const CheckIcon  = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>;
const WarnIcon   = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>;

export default function ProfilePage() {
  const { lang, isAr } = useLang();
  const T = TR[lang];
  const { user, updateUser } = useAuth();
  const { theme, toggle, isDark } = useTheme();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState({});
  const [avatarFile, setAvatarFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const [pwdForm, setPwdForm] = useState({ oldPassword: "", newPassword: "", cPassword: "" });
  const [pwdSaving, setPwdSaving] = useState(false);

  useEffect(() => {
    profileAPI.get().then(r => {
      setProfile(r.data.date);
      setForm({
        userName: r.data.date.userName || "",
        phone: r.data.date.phone || "",
        street: r.data.date.address?.street || "",
        city: r.data.date.address?.city || "",
        governorate: r.data.date.address?.governorate || "",
        landMark: r.data.date.address?.landMark || "",
      });
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const saveProfile = async () => {
    setSaving(true); setMsg({ type: "", text: "" });
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => { if (v) fd.append(k, v); });
      if (avatarFile) fd.append("profilePicture", avatarFile);
      const { data } = await profileAPI.update(fd);
      setProfile(data.date);
      updateUser?.(data.date);
      setEditMode(false);
      setMsg({ type: "success", text: "Profile updated successfully!" });
    } catch (err) {
      setMsg({ type: "error", text: err.response?.data?.message || "Update failed" });
    }
    setSaving(false);
  };

  const savePassword = async () => {
    if (pwdForm.newPassword !== pwdForm.cPassword) { setMsg({ type: "error", text: "Passwords do not match" }); return; }
    setPwdSaving(true); setMsg({ type: "", text: "" });
    try {
      await profileAPI.updatePwd(pwdForm);
      setPwdForm({ oldPassword: "", newPassword: "", cPassword: "" });
      setMsg({ type: "success", text: "Password updated!" });
    } catch (err) {
      setMsg({ type: "error", text: err.response?.data?.message || "Failed to update password" });
    }
    setPwdSaving(false);
  };

  const set = k => e => setForm(f => ({...f, [k]: e.target.value}));
  const setPwd = k => e => setPwdForm(f => ({...f, [k]: e.target.value}));

  if (loading) return <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:300}}><span className="spinner" style={{width:32,height:32}} /></div>;

  const initials = profile?.userName?.split(" ").map(n=>n[0]).join("").toUpperCase().slice(0,2) || "U";

  return (
    <div className="fade-up" style={{maxWidth:600}}>
      {msg.text && (
        <div className={`alert ${msg.type==="success"?"alert-success":"alert-error"}`} style={{marginBottom:16}}>
          {msg.type==="success" ? <CheckIcon /> : <WarnIcon />} {msg.text}
        </div>
      )}

      {/* Profile Card */}
      <div className="card" style={{marginBottom:16}}>
        <div style={{display:"flex",alignItems:"flex-start",gap:20,marginBottom:20}}>
          <div style={{position:"relative"}}>
            <div className="avatar" style={{width:80,height:80,fontSize:28}}>
              {avatarFile
                ? <img src={URL.createObjectURL(avatarFile)} alt="preview" style={{width:"100%",height:"100%",objectFit:"cover"}} />
                : profile?.profilePicture?.secure_url
                  ? <img src={profile.profilePicture.secure_url} alt={profile.userName} style={{width:"100%",height:"100%",objectFit:"cover"}} />
                  : initials
              }
            </div>
            {editMode && (
              <label style={{position:"absolute",bottom:0,right:0,width:26,height:26,borderRadius:"50%",background:"var(--accent)",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",color:"#fff"}}>
                <CameraIcon />
                <input type="file" accept="image/*" hidden onChange={e => setAvatarFile(e.target.files[0])} />
              </label>
            )}
          </div>
          <div style={{flex:1}}>
            <div style={{fontSize:20,fontWeight:900}}>{profile?.userName}</div>
            <div style={{color:"var(--text-3)",fontSize:13,marginTop:2}}>{profile?.email}</div>
            <span className={`badge ${profile?.role==="farmer"?"badge-success":"badge-info"}`} style={{marginTop:8,display:"inline-flex"}}>{profile?.role}</span>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={() => { setEditMode(!editMode); setMsg({type:"",text:""}); }}>
            <EditIcon /> {editMode ? "Cancel" : "Edit"}
          </button>
        </div>

        {editMode ? (
          <>
            <div className="field-row">
              <div className="field"><label>Full Name</label><input value={form.userName} onChange={set("userName")} /></div>
              <div className="field"><label>Phone</label><input value={form.phone} onChange={set("phone")} /></div>
            </div>
            <div className="field-row">
              <div className="field"><label>Street</label><input value={form.street} onChange={set("street")} /></div>
              <div className="field"><label>City</label><input value={form.city} onChange={set("city")} /></div>
            </div>
            <div className="field-row">
              <div className="field"><label>Governorate</label><input value={form.governorate} onChange={set("governorate")} /></div>
              <div className="field"><label>Landmark</label><input value={form.landMark} onChange={set("landMark")} /></div>
            </div>
            <button className="btn btn-primary btn-full" onClick={saveProfile} disabled={saving}>
              {saving ? <><span className="spinner" style={{width:14,height:14}} /> Saving…</> : "Save Profile"}
            </button>
          </>
        ) : (
          <div>
            {[
              ["Phone",       profile?.phone||"—"],
              ["Street",      profile?.address?.street||"—"],
              ["City",        profile?.address?.city||"—"],
              ["Governorate", profile?.address?.governorate||"—"],
              ["Member since",new Date(profile?.createdAt).toLocaleDateString()],
            ].map(([k,v]) => (
              <div key={k} style={{display:"flex",justifyContent:"space-between",padding:"8px 0",borderBottom:"1px solid var(--border)",fontSize:14}}>
                <span style={{color:"var(--text-3)"}}>{k}</span>
                <span style={{fontWeight:600}}>{v}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Theme Toggle */}
      <div className="card" style={{marginBottom:16}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <div>
            <div style={{fontWeight:700}}>Theme</div>
            <div style={{fontSize:13,color:"var(--text-3)",marginTop:2}}>Currently: {isDark ? "Dark Mode" : "Light Mode"}</div>
          </div>
          <button className="btn btn-outline" onClick={toggle}>
            {isDark ? <><SunIcon /> Switch to Light</> : <><MoonIcon /> Switch to Dark</>}
          </button>
        </div>
      </div>

      {/* Change Password */}
      <div className="card">
        <div style={{fontWeight:700,marginBottom:16}}>Change Password</div>
        <div className="field"><label>Current Password</label><input type="password" value={pwdForm.oldPassword} onChange={setPwd("oldPassword")} /></div>
        <div className="field"><label>New Password</label><input type="password" value={pwdForm.newPassword} onChange={setPwd("newPassword")} minLength={6} /></div>
        <div className="field"><label>Confirm New Password</label><input type="password" value={pwdForm.cPassword} onChange={setPwd("cPassword")} /></div>
        <button className="btn btn-primary" onClick={savePassword} disabled={pwdSaving}>
          {pwdSaving ? <><span className="spinner" style={{width:14,height:14}} /> Updating…</> : "Update Password"}
        </button>
      </div>
    </div>
  );
}
