import React, { useState, useEffect, useCallback } from "react";
import { adminMarketAPI } from "../../services/api";
import { useLang, TR } from "../../context/LanguageContext";

const ImgIcon    = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{width:48,height:48}}><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>;
const SearchIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;
const InfoIcon   = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>;

export default function OfficialMarketPage() {
  const { lang, isAr } = useLang();
  const T = TR[lang];
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await adminMarketAPI.getAll({ page, limit: 16, search });
      setProducts(data.date.products);
      setTotal(data.date.total);
      setPages(data.date.pages);
    } catch {}
    setLoading(false);
  }, [page, search]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="fade-up">
      <div className="section-header">
        <div className="section-title">{isAr ? "أسعار السوق المرجعية" : "Official Market Reference Prices"}</div>
      </div>
      <div className="alert alert-info" style={{marginBottom:20}}>
        <InfoIcon />
        <span>{isAr ? "أسعار مرجعية يحددها المسؤول. يمكن للمزارعين البيع بين 80%–120% من هذه الأسعار. لا يمكن الشراء مباشرة من هنا." : "Reference prices set by admin. Farmers may list products between 80%–120% of these prices. No direct purchases available here."}</span>
      </div>

      <div className="filter-bar">
        <div className="search-bar" style={{flex:1,maxWidth:340}}>
          <SearchIcon />
          <input placeholder="Search products…" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <span style={{color:"var(--text-3)",fontSize:13}}>Updated daily</span>
      </div>

      {loading ? (
        <div style={{textAlign:"center",padding:60}}><span className="spinner" style={{width:32,height:32,margin:"0 auto"}} /></div>
      ) : (
        <div className="product-grid">
          {products.map(p => (
            <div key={p._id} className="card" style={{overflow:"hidden",padding:0}}>
              <div className="product-img">
                {p.image?.secure_url ? <img src={p.image.secure_url} alt={p.name} /> : <div style={{color:"var(--text-4)"}}><ImgIcon /></div>}
              </div>
              <div style={{padding:"14px 16px"}}>
                <div style={{fontWeight:700,fontSize:15,marginBottom:4}}>{p.name}</div>
                <div style={{fontSize:20,fontWeight:900,color:"var(--accent)"}}>EGP {p.officialPrice}/{p.unit}</div>
                <div style={{fontSize:12,color:"var(--text-3)",marginTop:6,display:"flex",gap:8,alignItems:"center"}}>
                  <span>{p.category?.name || "General"}</span>
                  <span style={{marginLeft:"auto",color:"var(--text-4)"}}>Updated {new Date(p.updatedAt).toLocaleDateString()}</span>
                </div>
                {p.description && <div style={{fontSize:12,color:"var(--text-3)",marginTop:8,lineHeight:1.5}}>{p.description}</div>}
                <div className="badge badge-info" style={{marginTop:10}}>{isAr ? "سعر مرجعي" : "Reference Price"}</div>
              </div>
            </div>
          ))}
          {!loading && products.length === 0 && (
            <div style={{gridColumn:"1/-1",textAlign:"center",padding:60,color:"var(--text-3)"}}>No products in official market yet</div>
          )}
        </div>
      )}

      {pages > 1 && (
        <div className="pagination">
          <button className="page-btn" disabled={page===1} onClick={() => setPage(p=>p-1)}>‹</button>
          {[...Array(Math.min(pages,10))].map((_,i) => <button key={i} className={`page-btn ${page===i+1?"active":""}`} onClick={() => setPage(i+1)}>{i+1}</button>)}
          <button className="page-btn" disabled={page===pages} onClick={() => setPage(p=>p+1)}>›</button>
        </div>
      )}
    </div>
  );
}
