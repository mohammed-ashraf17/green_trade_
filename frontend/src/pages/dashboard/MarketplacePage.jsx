import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { cropAPI } from "../../services/api";
import { useLang, TR } from "../../context/LanguageContext";
import { useAuth } from "../../context/AuthContext";

const SearchIcon  = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;
const MapPinIcon  = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:13,height:13}}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>;
const StarIcon    = () => <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" style={{width:13,height:13}}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>;
const ImgPlaceholder = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" style={{width:52,height:52,opacity:0.3}}><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>;
const TrashIcon   = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;
const FilterIcon  = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16}}><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>;

// Category icons as SVG
const CatIcons = {
  all:        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16}}><path d="M12 22V12"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/><path d="M8 5.07A10 10 0 0 1 12 2a10 10 0 0 1 4 3.07"/></svg>,
  fruits:     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16}}><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>,
  vegetables: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16}}><path d="M7 20h10"/><path d="M10 20c5.5-2.5.8-6.4 3-10"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/></svg>,
  legumes:    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:16,height:16}}><path d="M12 2a10 10 0 0 1 10 10c0 5.52-4.48 10-10 10S2 17.52 2 12"/><path d="M8 12c0-2.21 1.79-4 4-4s4 1.79 4 4"/><circle cx="12" cy="12" r="2"/></svg>,
};

const CATEGORY_TABS = [
  { val: "",           label: "All Products",  icon: CatIcons.all,        color: "var(--accent)" },
  { val: "fruits",     label: "Fruits",        icon: CatIcons.fruits,     color: "#e53935" },
  { val: "vegetables", label: "Vegetables",    icon: CatIcons.vegetables, color: "#43a047" },
  { val: "legumes",    label: "Legumes",       icon: CatIcons.legumes,    color: "#f9a825" },
];

export default function MarketplacePage() {
  const { lang, isAr } = useLang();
  const T = TR[lang];
  const nav = useNavigate();
  const { user } = useAuth();
  // Only admin can delete from marketplace — traders cannot
  const isAdmin = user?.role === "admin";

  const [crops, setCrops]             = useState([]);
  const [categories, setCategories]   = useState([]);
  const [total, setTotal]             = useState(0);
  const [pages, setPages]             = useState(1);
  const [page, setPage]               = useState(1);
  const [search, setSearch]           = useState("");
  const [category, setCategory]       = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [governorate, setGovernorate] = useState("");
  const [minPrice, setMinPrice]       = useState("");
  const [maxPrice, setMaxPrice]       = useState("");
  const [loading, setLoading]         = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await cropAPI.getAll({ page, limit: 16, search, category, categoryName, governorate, minPrice, maxPrice });
      const d = data.date || data.data || {};
      setCrops(d.crops || []);
      setTotal(d.total || 0);
      setPages(d.pages || 1);
    } catch {}
    setLoading(false);
  }, [page, search, category, categoryName, governorate, minPrice, maxPrice]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { cropAPI.getCategories().then(r => setCategories(r.data.date || [])).catch(() => {}); }, []);
  useEffect(() => { setPage(1); }, [search, category, categoryName, governorate]);

  const deleteCrop = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm("Remove this listing from the marketplace?")) return;
    setActionLoading(true);
    try {
      await cropAPI.remove(id);
      setCrops(c => c.filter(x => x._id !== id));
      setTotal(t => t - 1);
    } catch {}
    setActionLoading(false);
  };

  const activeCat = CATEGORY_TABS.find(t => t.val === categoryName) || CATEGORY_TABS[0];

  return (
    <div className="fade-up">
      {/* Header */}
      <div className="section-header">
        <div>
          <div className="section-title">Farmer Marketplace</div>
          <div style={{ fontSize: 13, color: "var(--text-3)", marginTop: 4 }}>
            Browse fresh produce directly from local farmers — {total} products available
          </div>
        </div>
      </div>

      {/* Category Tabs */}
      <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
        {CATEGORY_TABS.map(cat => {
          const active = categoryName === cat.val;
          return (
            <button
              key={cat.val}
              onClick={() => setCategoryName(cat.val)}
              style={{
                display: "flex", alignItems: "center", gap: 7,
                padding: "8px 18px", borderRadius: 24,
                border: `2px solid ${active ? cat.color : "var(--border)"}`,
                background: active ? cat.color + "18" : "transparent",
                color: active ? cat.color : "var(--text-2)",
                fontWeight: 700, cursor: "pointer", transition: "all .18s",
                fontSize: 14,
              }}
            >
              {cat.icon} {cat.label}
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="filter-bar" style={{ marginBottom: 24 }}>
        <div className="search-bar" style={{ flex: 1, maxWidth: 300 }}>
          <SearchIcon />
          <input placeholder="Search crops…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="filter-select" value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">All Categories</option>
          {categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
        <select className="filter-select" value={governorate} onChange={e => setGovernorate(e.target.value)} style={{width:150}}>
          <option value="">All Governorates</option>
          {["Cairo","Alexandria","Giza","Qalyubia","Port Said","Suez","Dakahlia","Sharqia","Kafr El Sheikh",
            "Gharbia","Menoufia","Beheira","Ismailia","Damietta","Fayoum","Beni Suef","Minya","Asyut",
            "Sohag","Qena","Luxor","Aswan","Red Sea","New Valley","Matrouh","North Sinai","South Sinai"
          ].map(g => <option key={g} value={g}>{g}</option>)}
        </select>
        <input className="filter-select" type="number" placeholder="Min EGP" value={minPrice} onChange={e => setMinPrice(e.target.value)} style={{ width: 96 }} />
        <input className="filter-select" type="number" placeholder="Max EGP" value={maxPrice} onChange={e => setMaxPrice(e.target.value)} style={{ width: 96 }} />
        {(search || category || governorate || minPrice || maxPrice) && (
          <button
            className="btn btn-sm btn-outline"
            onClick={() => { setSearch(""); setCategory(""); setGovernorate(""); setMinPrice(""); setMaxPrice(""); }}
          >
            Clear
          </button>
        )}
      </div>

      {/* Active category label */}
      {categoryName && (
        <div style={{ marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ color: "var(--text-3)", fontSize: 13 }}>Showing:</span>
          <span style={{ color: activeCat.color, fontWeight: 700, fontSize: 13, display: "flex", alignItems: "center", gap: 5 }}>
            {activeCat.icon} {activeCat.label}
          </span>
          <span style={{ color: "var(--text-4)", fontSize: 13 }}>— {total} products</span>
        </div>
      )}

      {/* Grid */}
      {loading ? (
        <div style={{ textAlign: "center", padding: 60 }}>
          <span className="spinner" style={{ width: 36, height: 36, margin: "0 auto" }} />
        </div>
      ) : (
        <div className="product-grid">
          {crops.map(c => (
            <div
              key={c._id}
              className="product-card"
              onClick={() => nav(`/dashboard/marketplace/${c._id}`)}
              style={{ position: "relative", cursor: "pointer" }}
            >
              {/* Admin-only delete button */}
              {isAdmin && (
                <button
                  onClick={e => deleteCrop(c._id, e)}
                  disabled={actionLoading}
                  title="Remove listing"
                  style={{
                    position: "absolute", top: 8, right: 8, zIndex: 2,
                    background: "var(--danger)", color: "#fff", border: "none",
                    borderRadius: 6, padding: "5px 8px", cursor: "pointer",
                    display: "flex", alignItems: "center", gap: 4, fontSize: 11,
                  }}
                >
                  <TrashIcon /> Remove
                </button>
              )}

              {/* Product image */}
              <div className="product-img">
                {c.images?.[0]?.secure_url
                  ? <img src={c.images[0].secure_url} alt={c.name} />
                  : <div style={{ color: "var(--text-4)", display: "flex", alignItems: "center", justifyContent: "center", height: "100%" }}><ImgPlaceholder /></div>
                }
                {/* Category badge */}
                {c.adminProduct?.categoryName && (
                  <span style={{
                    position: "absolute", top: 8, left: 8,
                    background: "rgba(0,0,0,0.65)", color: "#fff",
                    fontSize: 10, fontWeight: 700, padding: "2px 8px", borderRadius: 10,
                    textTransform: "capitalize",
                  }}>
                    {c.adminProduct.categoryName}
                  </span>
                )}
              </div>

              <div className="product-body">
                <div className="product-name">{c.name}</div>
                <div className="product-price">
                  {c.priceTiers?.length > 1 ? (
                    <div style={{fontSize:13}}>
                      <div><span style={{color:"var(--accent)",fontWeight:700}}>EGP {c.priceTiers[0].pricePerUnit}</span><span style={{color:"var(--text-3)"}}> /{c.unit}</span> <span style={{fontSize:11,color:"var(--text-4)"}}>(Batch 1)</span></div>
                      <div><span style={{color:"#f9a825",fontWeight:700}}>EGP {c.priceTiers[1].pricePerUnit}</span><span style={{color:"var(--text-3)"}}> /{c.unit}</span> <span style={{fontSize:11,color:"var(--text-4)"}}>(Batch 2)</span></div>
                    </div>
                  ) : (
                    <>
                      <span style={{ color: "var(--accent)", fontWeight: 800, fontSize: 18 }}>EGP {c.pricePerUnit}</span>
                      <span style={{ color: "var(--text-3)", fontSize: 13 }}>/{c.unit}</span>
                    </>
                  )}
                </div>
                <div className="product-meta" style={{ marginTop: 6 }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <MapPinIcon /> Location: {c.governorate || c.farmer?.address?.governorate || "—"}
                  </span>
                </div>
                <div className="product-meta" style={{ marginTop: 4, justifyContent: "space-between" }}>
                  <span style={{ color: "var(--text-3)", fontSize: 12 }}>
                    by {c.farmer?.userName}
                    {(c.farmer?.isDeleted || c.farmer?.status === "deleted") && (
                      <span className="badge badge-danger" style={{marginLeft:4,fontSize:9}}>Deleted</span>
                    )}
                  </span>
                  {c.averageRating > 0 && (
                    <span style={{ display: "flex", alignItems: "center", gap: 3, color: "#ffb300" }}>
                      <StarIcon /> <span style={{ color: "var(--text-2)", fontSize: 12 }}>{c.averageRating.toFixed(1)}</span>
                      <span style={{fontSize:11,color:"var(--text-3)"}}>({c.reviewCount})</span>
                    </span>
                  )}
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
                  <span className="badge badge-success" style={{ fontSize: 11 }}>Available</span>
                  <span style={{ fontSize: 12, color: "var(--text-3)", fontWeight: 600 }}>{c.quantity} {c.unit}</span>
                </div>
              </div>
            </div>
          ))}

          {!loading && crops.length === 0 && (
            <div style={{ gridColumn: "1/-1", textAlign: "center", padding: 60, color: "var(--text-3)" }}>
              <div style={{ fontSize: 48, marginBottom: 16, opacity: 0.3 }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" style={{ width: 64, height: 64, margin: "0 auto", display: "block" }}>
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                </svg>
              </div>
              <div style={{ fontWeight: 600, fontSize: 16, marginBottom: 8 }}>No products found</div>
              <div style={{ fontSize: 14 }}>Try adjusting your filters or search terms.</div>
            </div>
          )}
        </div>
      )}

      {/* Pagination */}
      {pages > 1 && (
        <div className="pagination">
          <button className="page-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}><polyline points="15 18 9 12 15 6"/></svg>
          </button>
          {[...Array(Math.min(pages, 10))].map((_, i) => (
            <button key={i} className={`page-btn ${page === i + 1 ? "active" : ""}`} onClick={() => setPage(i + 1)}>{i + 1}</button>
          ))}
          <button className="page-btn" disabled={page === pages} onClick={() => setPage(p => p + 1)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:14,height:14}}><polyline points="9 18 15 12 9 6"/></svg>
          </button>
        </div>
      )}
    </div>
  );
}
