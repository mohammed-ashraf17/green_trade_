import React, { useState, useEffect, useCallback } from "react";
import { adminMarketAPI, cropAPI } from "../../services/api";

const PlusIcon   = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
const EditIcon   = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>;
const TrashIcon  = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;
const ImgIcon    = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>;
const SearchIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;

const EMPTY = { name: "", officialPrice: "", unit: "kg", description: "", category: "", categoryName: "vegetables" };

export default function AdminMarketPage() {
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [categoryNameFilter, setCategoryNameFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [modal, setModal] = useState(null); // null | "add" | "edit"
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [imageFile, setImageFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await adminMarketAPI.getAll({ page, limit: 16, search, categoryName: categoryNameFilter });
      setProducts(data.date.products);
      setTotal(data.date.total);
      setPages(data.date.pages);
    } catch {}
    setLoading(false);
  }, [page, search, categoryNameFilter]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { cropAPI.getCategories().then(r => setCategories(r.data.date || [])).catch(() => {}); }, []);

  const openAdd = () => { setForm(EMPTY); setImageFile(null); setEditing(null); setError(""); setModal("add"); };
  const openEdit = (p) => { setForm({ name: p.name, officialPrice: p.officialPrice, unit: p.unit, description: p.description||"", category: p.category?._id||"" }); setEditing(p); setImageFile(null); setError(""); setModal("edit"); };

  const save = async () => {
    if (!form.name || !form.officialPrice) { setError("Name and price are required"); return; }
    setSaving(true); setError("");
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => { if (v) fd.append(k, v); });
      if (imageFile) fd.append("image", imageFile);
      if (modal === "add") {
        const { data } = await adminMarketAPI.create(fd);
        setProducts(p => [data.date, ...p]);
      } else {
        const { data } = await adminMarketAPI.update(editing._id, fd);
        setProducts(p => p.map(x => x._id === editing._id ? data.date : x));
      }
      setModal(null);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save");
    }
    setSaving(false);
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this product?")) return;
    try {
      await adminMarketAPI.remove(id);
      setProducts(p => p.filter(x => x._id !== id));
    } catch {}
  };

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <div className="fade-up">
      <div className="section-header">
        <div className="section-title">Official Marketplace ({total})</div>
        <button className="btn btn-primary btn-sm" onClick={openAdd}><PlusIcon /> Add Product</button>
      </div>
      <p style={{color:"var(--text-3)",fontSize:13,marginBottom:16}}>
        Official average market prices for reference only. Farmers may list products between 80%–120% of these prices.
      </p>

      {/* Category Tabs */}
      <div style={{display:"flex",gap:8,marginBottom:14,flexWrap:"wrap"}}>
        {[{val:"",label:"All"},{val:"fruits",label:"Fruits"},{val:"vegetables",label:"Vegetables"},{val:"legumes",label:"Legumes"}].map(c => (
          <button key={c.val} onClick={() => { setCategoryNameFilter(c.val); setPage(1); }}
            style={{padding:"6px 16px",borderRadius:20,border:`2px solid ${categoryNameFilter===c.val?"var(--accent)":"var(--border)"}`,background:categoryNameFilter===c.val?"var(--accent)":"transparent",color:categoryNameFilter===c.val?"#fff":"var(--text-2)",fontWeight:600,cursor:"pointer",transition:"all .2s",fontSize:13}}>
            {c.label}
          </button>
        ))}
      </div>
      <div className="filter-bar">
        <div className="search-bar" style={{flex:1,maxWidth:340}}>
          <SearchIcon />
          <input placeholder="Search products…" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
      </div>

      {loading ? (
        <div style={{textAlign:"center",padding:60}}><span className="spinner" style={{width:32,height:32,margin:"0 auto"}} /></div>
      ) : (
        <div className="product-grid">
          {products.map(p => (
            <div key={p._id} className="product-card">
              <div className="product-img">
                {p.image?.secure_url ? <img src={p.image.secure_url} alt={p.name} /> : <ImgIcon />}
              </div>
              <div className="product-body">
                <div className="product-name">{p.name}</div>
                <div className="product-price">EGP {p.officialPrice}/{p.unit}</div>
                <div className="product-meta">{p.categoryName ? `${p.categoryName === "fruits" ? "Fruits" : p.categoryName === "legumes" ? "Legumes" : "Vegetables"} ${p.categoryName}` : p.category?.name || "Uncategorized"}</div>
                {!p.isActive && <span className="badge badge-danger" style={{marginTop:6}}>Inactive</span>}
                <div style={{display:"flex",gap:8,marginTop:10}}>
                  <button className="btn btn-ghost btn-sm" onClick={() => openEdit(p)}><EditIcon /></button>
                  <button className="btn btn-danger btn-sm" onClick={() => remove(p._id)}><TrashIcon /></button>
                </div>
              </div>
            </div>
          ))}
          {products.length === 0 && (
            <div style={{gridColumn:"1/-1",textAlign:"center",padding:48,color:"var(--text-3)"}}>
              No products yet. Add the first official product.
            </div>
          )}
        </div>
      )}

      {pages > 1 && (
        <div className="pagination">
          <button className="page-btn" disabled={page===1} onClick={() => setPage(p=>p-1)}>‹</button>
          {[...Array(pages)].map((_,i) => <button key={i} className={`page-btn ${page===i+1?"active":""}`} onClick={() => setPage(i+1)}>{i+1}</button>)}
          <button className="page-btn" disabled={page===pages} onClick={() => setPage(p=>p+1)}>›</button>
        </div>
      )}

      {modal && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{modal === "add" ? "Add Product" : "Edit Product"}</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setModal(null)}>×</button>
            </div>
            {error && <div className="alert alert-error" style={{marginBottom:12}}>{error}</div>}
            <div className="field"><label>Product Name</label><input value={form.name} onChange={set("name")} placeholder="e.g. Tomatoes" /></div>
            <div className="field-row">
              <div className="field"><label>Official Price (EGP)</label><input type="number" min="0" value={form.officialPrice} onChange={set("officialPrice")} /></div>
              <div className="field">
                <label>Unit</label>
                <select value={form.unit} onChange={set("unit")}>
                  {["kg","ton","piece","box","bunch"].map(u => <option key={u} value={u}>{u}</option>)}
                </select>
              </div>
            </div>
            <div className="field">
              <label>Category Type</label>
              <select value={form.categoryName} onChange={set("categoryName")}>
                <option value="vegetables">Vegetables</option>
                <option value="fruits">Fruits</option>
                <option value="legumes">Legumes</option>
              </select>
            </div>
            <div className="field">
              <label>Category</label>
              <select value={form.category} onChange={set("category")}>
                <option value="">Select category</option>
                {categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
            <div className="field"><label>Description</label><textarea value={form.description} onChange={set("description")} placeholder="Product description…" /></div>
            <div className="field">
              <label>Product Image</label>
              <input type="file" accept="image/*" onChange={e => setImageFile(e.target.files[0])} style={{color:"var(--text-2)",fontSize:13}} />
            </div>
            <div style={{display:"flex",gap:10,marginTop:4}}>
              <button className="btn btn-ghost" style={{flex:1}} onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" style={{flex:1}} onClick={save} disabled={saving}>
                {saving ? <><span className="spinner" style={{width:14,height:14}} /> Saving…</> : "Save Product"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
