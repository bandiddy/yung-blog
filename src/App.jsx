import { useState, useEffect, useRef } from "react";

function isPublicMode() {
  try { return new URLSearchParams(window.location.search).get("public") === "1"; } catch { return false; }
}
function getShareUrl() {
  try { const u = new URL(window.location.href); u.searchParams.set("public","1"); return u.toString(); }
  catch { return window.location.href + "?public=1"; }
}

const DEFAULT_CATEGORIES = ["Wine","Golf","Tech","Work","Unemployment","Industry Life","Family","Friends","Relationships"];

const SEED_POSTS = [
  { id:"seed-1", title:"Natural Wine and the Joy of Not Knowing What You're Drinking", date:"May 14, 2026", dateISO:"2026-05-14", tags:["Wine"], postType:"text",
    excerpt:"There's a bottle on my counter with a label that says almost nothing useful — a name, a region, a drawing of a dog. I opened it anyway. It was the best thing I drank all year.",
    content:`There's a bottle on my counter with a label that says almost nothing useful — a name, a region, a drawing of a dog. No vintage, no grape variety, no helpful tasting notes about blackcurrant or forest floor. Just the dog.\n\nI opened it anyway. It was the best thing I drank all year.\n\n**Natural wine has a marketing problem.**\n\nOr rather, it has the opposite of a marketing problem. Its advocates are aggressively uninterested in selling it to you.\n\nHere's what I've come to understand: the reason natural wine resists description is because it resists consistency. A conventionally made wine is an engineered product — reliable, predictable, optimized for a palate profile. A natural wine is closer to a document. It records a place, a season, a set of decisions.\n\n*It tasted like fizzy peach and wet stone and something I couldn't name.*\n\nI've been drinking more carefully since then. Not more expensively — if anything, the opposite. The most interesting bottles I've found have cost less than a cinema ticket.`,
    images:[], readTime:"4 min read" },
  { id:"seed-2", title:"My Handicap Is a Lie and I'm Fine With That", date:"April 28, 2026", dateISO:"2026-04-28", tags:["Golf","Work"], postType:"text",
    excerpt:"I've been carrying a 14 for three years. On good days I shoot 82. On most days I remind myself that golf is a game of managing disappointment with dignity.",
    content:`I've been carrying a 14 for three years. On good days I shoot 82. On most days I remind myself that golf is a game of managing disappointment with dignity.\n\nThe handicap system is, in theory, a great equalizer. In practice it is a document of your most optimistic performances, selectively remembered.\n\n**Every golfer lies a little.** Not about their score — most people are scrupulously honest about that — but about their expectations. You tell yourself this round will be different. The driver feels good on the range. The conditions are perfect. And then the first hole happens.\n\nI've stopped fighting it. The gap between who I am on the range and who I am on the course is where all the interesting stuff lives. It's where humility gets built, slowly, against your will.`,
    images:[], readTime:"5 min read" },
  { id:"seed-3", title:"What Nobody Tells You About Being Unemployed", date:"April 10, 2026", dateISO:"2026-04-10", tags:["Unemployment","Work","Relationships"], postType:"text",
    excerpt:"Week one felt like a vacation. Week three felt like a verdict. Somewhere around week six I stopped checking LinkedIn every hour.",
    content:`Week one felt like a vacation. Week three felt like a verdict. Somewhere around week six I stopped checking LinkedIn every hour and started figuring out what I actually wanted.\n\nHere's the thing nobody mentions: unemployment has a texture. It changes week by week. The first days are disorienting in a pleasant way — coffee at 10am, long walks, the strange luxury of an unscheduled afternoon. Then the guilt arrives.\n\n**The guilt is the worst part.** Not the financial stress, not the uncertainty — the guilt about enjoying the rest.\n\nBut somewhere in week five or six, something shifts. The inbox stops feeling like a verdict. The rejection emails start feeling like data.`,
    images:[], readTime:"6 min read" },
];

function estimateReadTime(content) {
  const w = (content||"").trim().split(/\s+/).length;
  return `${Math.max(1,Math.round(w/200))} min read`;
}
function formatDate(iso) {
  return new Date(iso+"T12:00:00").toLocaleDateString("en-US",{year:"numeric",month:"long",day:"numeric"});
}
function parseMarkdown(text) {
  return (text||"").split("\n\n").map((para,i)=>{
    const parts = para.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((p,j)=>{
      if(p.startsWith("**")&&p.endsWith("**")) return <strong key={j}>{p.slice(2,-2)}</strong>;
      if(p.startsWith("*")&&p.endsWith("*")) return <em key={j}>{p.slice(1,-1)}</em>;
      return p;
    });
    return <p key={i}>{parts}</p>;
  });
}
function fileToBase64(file) {
  return new Promise((res,rej)=>{
    const r = new FileReader();
    r.onload = ()=>res(r.result);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,500;0,600;1,400;1,500&family=DM+Sans:wght@300;400;500&display=swap');
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
  :root{
    --ink:#1a1814;--ink-mid:#4a4844;--ink-light:#8a8880;--ink-faint:#c8c6c0;
    --paper:#faf9f6;--paper-mid:#f3f1ec;--paper-warm:#ede9e0;
    --accent:#2d6a4f;--accent-light:#e8f3ee;
    --serif:'Lora',Georgia,serif;--sans:'DM Sans',system-ui,sans-serif;
    --wide:1080px;
  }
  html{font-size:16px;scroll-behavior:smooth;}
  body{font-family:var(--sans);background:var(--paper);color:var(--ink);line-height:1.6;-webkit-font-smoothing:antialiased;}

  /* LOGIN */
  .login-page{min-height:100vh;display:flex;align-items:center;justify-content:center;background:var(--paper);padding:2rem;}
  .login-card{width:100%;max-width:420px;text-align:center;}
  .login-logo{font-family:var(--serif);font-size:1.75rem;font-weight:600;color:var(--ink);letter-spacing:-0.02em;margin-bottom:0.5rem;}
  .login-tagline{font-size:0.9rem;color:var(--ink-light);margin-bottom:3rem;}
  .login-box{background:white;border:1px solid var(--ink-faint);border-radius:12px;padding:2.5rem 2rem;}
  .login-title{font-family:var(--serif);font-size:1.25rem;font-weight:500;color:var(--ink);margin-bottom:0.5rem;}
  .login-sub{font-size:0.875rem;color:var(--ink-light);margin-bottom:2rem;line-height:1.6;}
  .google-btn{width:100%;display:flex;align-items:center;justify-content:center;gap:0.75rem;padding:0.875rem 1.5rem;background:white;border:1.5px solid var(--ink-faint);border-radius:8px;font-family:var(--sans);font-size:0.9375rem;font-weight:500;color:var(--ink);cursor:pointer;transition:border-color 0.15s,box-shadow 0.15s;}
  .google-btn:hover{border-color:var(--ink-mid);box-shadow:0 2px 8px rgba(0,0,0,0.08);}
  .login-divider{display:flex;align-items:center;gap:1rem;margin:1.5rem 0;}
  .login-divider::before,.login-divider::after{content:'';flex:1;height:1px;background:var(--ink-faint);}
  .login-divider span{font-size:0.75rem;color:var(--ink-light);text-transform:uppercase;letter-spacing:0.08em;}
  .demo-btn{width:100%;padding:0.75rem;background:var(--accent-light);border:1.5px solid var(--accent);border-radius:8px;font-family:var(--sans);font-size:0.875rem;font-weight:500;color:var(--accent);cursor:pointer;transition:background 0.15s;}
  .demo-btn:hover{background:#d4ebe0;}
  .login-note{font-size:0.775rem;color:var(--ink-light);margin-top:1.5rem;line-height:1.6;}

  /* NAV */
  .nav{position:sticky;top:0;z-index:100;background:var(--paper);border-bottom:1px solid var(--ink-faint);padding:0 1.5rem;}
  .nav-inner{max-width:var(--wide);margin:0 auto;display:flex;align-items:center;justify-content:space-between;height:60px;gap:1rem;}
  .nav-logo{font-family:var(--serif);font-size:1.25rem;font-weight:600;color:var(--ink);cursor:pointer;letter-spacing:-0.02em;border:none;background:none;flex-shrink:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:60vw;}
  .nav-right{display:flex;align-items:center;gap:0.75rem;}
  .nav-desktop-btns{display:flex;align-items:center;gap:0.75rem;}
  .nav-user{display:flex;align-items:center;gap:0.625rem;font-size:0.8125rem;color:var(--ink-mid);}
  .nav-avatar{width:30px;height:30px;border-radius:50%;background:var(--accent);display:flex;align-items:center;justify-content:center;color:white;font-size:0.75rem;font-weight:600;flex-shrink:0;overflow:hidden;}
  .nav-avatar img{width:100%;height:100%;object-fit:cover;}
  .nav-btn{font-family:var(--sans);font-size:0.8rem;font-weight:500;letter-spacing:0.06em;text-transform:uppercase;color:var(--ink-mid);background:none;border:1px solid var(--ink-faint);border-radius:4px;padding:0.35rem 0.75rem;cursor:pointer;transition:all 0.15s;white-space:nowrap;}
  .nav-btn:hover{color:var(--ink);border-color:var(--ink-mid);}
  .nav-btn.primary{background:var(--accent);color:white;border-color:var(--accent);}
  .nav-btn.primary:hover{background:#235840;border-color:#235840;}
  .share-btn{display:inline-flex;align-items:center;gap:0.5rem;font-family:var(--sans);font-size:0.8rem;font-weight:500;letter-spacing:0.06em;text-transform:uppercase;color:var(--ink-mid);background:none;border:1px solid var(--ink-faint);border-radius:4px;padding:0.35rem 0.75rem;cursor:pointer;transition:all 0.15s;white-space:nowrap;}
  .share-btn:hover{color:var(--ink);border-color:var(--ink-mid);}
  .share-btn.copied{color:var(--accent);border-color:var(--accent);background:var(--accent-light);}
  /* hamburger */
  .nav-hamburger{display:none;flex-direction:column;justify-content:center;gap:5px;background:none;border:none;cursor:pointer;padding:6px;border-radius:4px;flex-shrink:0;}
  .nav-hamburger span{display:block;width:22px;height:2px;background:var(--ink);border-radius:2px;transition:all 0.2s;}
  .nav-hamburger.open span:nth-child(1){transform:translateY(7px) rotate(45deg);}
  .nav-hamburger.open span:nth-child(2){opacity:0;transform:scaleX(0);}
  .nav-hamburger.open span:nth-child(3){transform:translateY(-7px) rotate(-45deg);}
  /* mobile dropdown */
  .nav-mobile-menu{display:none;position:absolute;top:60px;left:0;right:0;background:var(--paper);border-bottom:2px solid var(--ink-faint);padding:1rem 1.5rem 1.25rem;z-index:99;flex-direction:column;gap:0.625rem;box-shadow:0 6px 20px rgba(0,0,0,0.08);}
  .nav-mobile-menu.open{display:flex;}
  .nav-mobile-user{display:flex;align-items:center;gap:0.75rem;padding-bottom:0.875rem;margin-bottom:0.25rem;border-bottom:1px solid var(--ink-faint);}
  .nav-mobile-user-info{display:flex;flex-direction:column;gap:2px;}
  .nav-mobile-user-name{font-size:0.9rem;color:var(--ink);font-weight:500;line-height:1.2;}
  .nav-mobile-user-role{font-size:0.75rem;color:var(--ink-light);}
  .nav-mobile-btn{width:100%;font-family:var(--sans);font-size:0.9rem;font-weight:500;text-align:left;color:var(--ink);background:none;border:1px solid var(--ink-faint);border-radius:6px;padding:0.7rem 1rem;cursor:pointer;transition:all 0.15s;display:flex;align-items:center;gap:0.625rem;}
  .nav-mobile-btn:hover{border-color:var(--ink-mid);background:var(--paper-mid);}
  .nav-mobile-btn.primary{background:var(--accent);color:white;border-color:var(--accent);}
  .nav-mobile-btn.primary:hover{background:#235840;}
  .nav-mobile-btn.danger{color:#dc2626;border-color:#fca5a5;}
  .nav-mobile-btn.danger:hover{background:#fee2e2;border-color:#dc2626;}

  /* PUBLIC BANNER */
  .public-banner{background:var(--accent);color:white;text-align:center;padding:0.6rem 1rem;font-size:0.8125rem;letter-spacing:0.03em;}

  /* HERO */
  .hero{max-width:var(--wide);margin:0 auto;padding:5rem 2rem 4rem;display:grid;grid-template-columns:1fr 1fr;gap:4rem;align-items:end;border-bottom:1px solid var(--ink-faint);}
  .hero-label{font-size:0.75rem;letter-spacing:0.12em;text-transform:uppercase;color:var(--accent);font-weight:500;margin-bottom:1rem;display:block;}
  .hero-title{font-family:var(--serif);font-size:clamp(2rem,4vw,3.25rem);font-weight:500;line-height:1.15;letter-spacing:-0.02em;color:var(--ink);margin-bottom:1.25rem;cursor:pointer;}
  .hero-img{width:100%;max-height:300px;object-fit:cover;border-radius:6px;margin-bottom:1.25rem;cursor:pointer;}
  .hero-excerpt{font-size:1.0625rem;color:var(--ink-mid);line-height:1.75;margin-bottom:1.5rem;}
  .hero-meta{display:flex;align-items:center;gap:1rem;font-size:0.8125rem;color:var(--ink-light);flex-wrap:wrap;}
  .hero-sidebar{padding-left:4rem;border-left:1px solid var(--ink-faint);}
  .hero-sidebar-title{font-size:0.75rem;letter-spacing:0.12em;text-transform:uppercase;color:var(--ink-light);margin-bottom:1.5rem;display:block;}
  .read-more-btn{display:inline-flex;align-items:center;gap:0.5rem;font-size:0.875rem;font-weight:500;color:var(--accent);background:none;border:none;cursor:pointer;padding:0;transition:gap 0.2s;}
  .read-more-btn:hover{gap:0.75rem;}

  /* TAGS */
  .tag-list{display:flex;flex-wrap:wrap;gap:0.4rem;margin-bottom:0.875rem;}
  .tag{display:inline-block;font-family:var(--sans);font-size:0.6875rem;letter-spacing:0.08em;text-transform:uppercase;font-weight:500;color:var(--accent);background:var(--accent-light);border:1px solid #b8ddc8;border-radius:3px;padding:2px 8px;cursor:pointer;transition:background 0.15s,color 0.15s;}
  .tag:hover{background:#c8ecd8;color:#1a4f38;}
  .post-type-badge{display:inline-flex;align-items:center;gap:0.3rem;font-family:var(--sans);font-size:0.6875rem;letter-spacing:0.06em;text-transform:uppercase;font-weight:500;color:var(--ink-light);background:var(--paper-warm);border:1px solid var(--ink-faint);border-radius:3px;padding:2px 8px;}

  /* MAIN */
  .main{max-width:var(--wide);margin:0 auto;padding:4rem 2rem 6rem;display:grid;grid-template-columns:1fr 300px;gap:5rem;}
  .posts-header{display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:2.5rem;padding-bottom:1rem;border-bottom:1px solid var(--ink-faint);gap:1rem;flex-wrap:wrap;}
  .filter-tabs{display:flex;gap:0.75rem 1.25rem;flex-wrap:wrap;flex:1;}
  .filter-tab{font-family:var(--sans);font-size:0.8rem;letter-spacing:0.05em;color:var(--ink-light);background:none;border:none;cursor:pointer;padding-bottom:2px;transition:color 0.15s;border-bottom:1px solid transparent;white-space:nowrap;}
  .filter-tab:hover{color:var(--ink-mid);}
  .filter-tab.active{color:var(--ink);border-bottom-color:var(--ink);}
  .posts-count{font-size:0.8125rem;color:var(--ink-light);white-space:nowrap;padding-top:2px;}

  /* POST CARDS */
  .post-card{padding:2rem 0;border-bottom:1px solid var(--paper-warm);cursor:pointer;position:relative;}
  .post-card:last-child{border-bottom:none;}
  .post-card-top{display:flex;align-items:center;gap:0.75rem;margin-bottom:0.625rem;flex-wrap:wrap;}
  .post-date{font-size:0.8125rem;color:var(--ink-light);}
  .post-sep{color:var(--ink-faint);font-size:0.75rem;}
  .post-title{font-family:var(--serif);font-size:1.4375rem;font-weight:500;color:var(--ink);line-height:1.3;letter-spacing:-0.01em;margin-bottom:0.625rem;transition:color 0.15s;}
  .post-card:hover .post-title{color:var(--accent);}
  .post-excerpt{font-size:0.9375rem;color:var(--ink-mid);line-height:1.7;margin-bottom:0.875rem;}
  .post-footer{display:flex;align-items:center;gap:0.75rem;}
  .read-time{font-size:0.8125rem;color:var(--ink-light);}
  .empty-state{padding:3rem 0;color:var(--ink-light);font-family:var(--serif);font-style:italic;font-size:1rem;}
  .delete-post-btn{position:absolute;top:1.5rem;right:0;background:none;border:none;color:var(--ink-faint);font-size:0.8rem;cursor:pointer;padding:4px 8px;border-radius:4px;transition:all 0.15s;opacity:0;}
  .post-card:hover .delete-post-btn{opacity:1;}
  .delete-post-btn:hover{background:#fee2e2;color:#dc2626;}
  /* card thumbnail */
  .card-thumb{width:100%;height:200px;object-fit:cover;border-radius:6px;margin-bottom:1rem;display:block;}
  .card-thumb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:0.5rem;margin-bottom:1rem;}
  .card-thumb-grid img{width:100%;height:90px;object-fit:cover;border-radius:4px;}

  /* SIDEBAR */
  .sidebar-section{margin-bottom:2.5rem;}
  .sidebar-heading{font-size:0.6875rem;letter-spacing:0.12em;text-transform:uppercase;font-weight:500;color:var(--ink-light);margin-bottom:1.25rem;padding-bottom:0.75rem;border-bottom:1px solid var(--ink-faint);}
  .about-text{font-size:0.9rem;color:var(--ink-mid);line-height:1.75;margin-bottom:1rem;}
  .s-avatar{width:72px;height:72px;border-radius:50%;background:var(--paper-warm);border:2px solid var(--ink-faint);margin-bottom:1rem;display:flex;align-items:center;justify-content:center;font-family:var(--serif);font-size:1.375rem;color:var(--ink-mid);overflow:hidden;}
  .s-avatar img{width:100%;height:100%;object-fit:cover;}
  .category-list{list-style:none;}
  .category-list li{display:flex;align-items:center;justify-content:space-between;padding:0.55rem 0;border-bottom:1px solid var(--paper-warm);}
  .category-list li:last-child{border-bottom:none;}
  .cat-name{font-size:0.875rem;color:var(--ink-mid);cursor:pointer;transition:color 0.15s;flex:1;}
  .cat-name:hover{color:var(--ink);}
  .cat-right{display:flex;align-items:center;gap:0.25rem;}
  .category-count{font-size:0.75rem;color:var(--ink-light);background:var(--paper-mid);padding:2px 8px;border-radius:10px;}
  .remove-cat-btn{background:none;border:none;color:var(--ink-faint);cursor:pointer;font-size:0.7rem;padding:2px 4px;transition:color 0.15s;}
  .remove-cat-btn:hover{color:#dc2626;}
  .add-topic-row{display:flex;gap:0.5rem;margin-top:1rem;}
  .add-topic-input{flex:1;font-family:var(--sans);font-size:0.875rem;color:var(--ink);background:var(--paper-mid);border:1px solid var(--ink-faint);border-radius:4px;padding:0.45rem 0.75rem;outline:none;transition:border-color 0.15s;}
  .add-topic-input::placeholder{color:var(--ink-light);}
  .add-topic-input:focus{border-color:var(--ink-mid);}
  .add-topic-btn{font-family:var(--sans);font-size:0.875rem;font-weight:500;color:white;background:var(--ink);border:none;border-radius:4px;padding:0.45rem 0.85rem;cursor:pointer;transition:background 0.15s;}
  .add-topic-btn:hover{background:var(--accent);}
  .add-topic-error{font-size:0.75rem;color:#dc2626;margin-top:0.4rem;}
  .recent-post{padding:0.75rem 0;border-bottom:1px solid var(--paper-warm);cursor:pointer;}
  .recent-post:last-child{border-bottom:none;}
  .recent-post-title{font-family:var(--serif);font-size:0.9rem;color:var(--ink);line-height:1.4;margin-bottom:0.25rem;transition:color 0.15s;}
  .recent-post:hover .recent-post-title{color:var(--accent);}
  .recent-post-date{font-size:0.775rem;color:var(--ink-light);}

  /* ARTICLE */
  .article-wrap{max-width:var(--wide);margin:0 auto;padding:3rem 2rem 6rem;display:grid;grid-template-columns:1fr 300px;gap:5rem;}
  .article-back{display:inline-flex;align-items:center;gap:0.5rem;font-size:0.8rem;color:var(--ink-light);background:none;border:none;cursor:pointer;margin-bottom:2.5rem;transition:color 0.15s;letter-spacing:0.08em;text-transform:uppercase;}
  .article-back:hover{color:var(--ink);}
  .article-meta{display:flex;align-items:center;gap:1rem;margin-bottom:1.25rem;flex-wrap:wrap;}
  .article-title{font-family:var(--serif);font-size:clamp(1.75rem,3.5vw,2.5rem);font-weight:500;line-height:1.2;letter-spacing:-0.025em;color:var(--ink);margin-bottom:0.75rem;}
  .article-divider{width:3rem;height:2px;background:var(--accent);margin-bottom:2.5rem;}
  .article-body{font-family:var(--serif);font-size:1.0625rem;line-height:1.85;color:var(--ink);}
  .article-body p{margin-bottom:1.5rem;}
  .article-body p:first-child::first-letter{font-size:3.5rem;font-weight:600;float:left;line-height:0.75;margin:0.1em 0.1em 0 0;color:var(--accent);}
  .article-body strong{font-weight:600;}
  .article-body em{font-style:italic;color:var(--ink-mid);}
  .article-actions{display:flex;gap:0.75rem;margin-top:3rem;padding-top:2rem;border-top:1px solid var(--ink-faint);}
  /* photo post article */
  .photo-post-hero{width:100%;border-radius:8px;margin-bottom:2rem;display:block;}
  .photo-gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:0.75rem;margin-bottom:2rem;}
  .photo-gallery img{width:100%;border-radius:6px;cursor:pointer;transition:opacity 0.15s;}
  .photo-gallery img:hover{opacity:0.9;}
  .photo-caption{font-family:var(--serif);font-size:1.0625rem;line-height:1.8;color:var(--ink-mid);font-style:italic;margin-bottom:1.5rem;}
  .photo-only-caption{font-family:var(--serif);font-size:1.125rem;line-height:1.8;color:var(--ink-mid);font-style:italic;}

  /* LIGHTBOX */
  .lightbox{position:fixed;inset:0;background:rgba(0,0,0,0.92);z-index:300;display:flex;align-items:center;justify-content:center;padding:1.5rem;}
  .lightbox img{max-width:100%;max-height:90vh;border-radius:4px;object-fit:contain;}
  .lightbox-close{position:absolute;top:1rem;right:1.25rem;background:none;border:none;color:white;font-size:1.75rem;cursor:pointer;line-height:1;}

  /* EDITOR */
  .editor-page{max-width:var(--wide);margin:0 auto;padding:3rem 2rem 6rem;display:grid;grid-template-columns:1fr 280px;gap:4rem;}
  .editor-back{display:inline-flex;align-items:center;gap:0.5rem;font-size:0.8rem;color:var(--ink-light);background:none;border:none;cursor:pointer;margin-bottom:2rem;transition:color 0.15s;letter-spacing:0.08em;text-transform:uppercase;}
  .editor-back:hover{color:var(--ink);}
  .editor-label{font-size:0.6875rem;letter-spacing:0.1em;text-transform:uppercase;color:var(--ink-light);font-weight:500;margin-bottom:0.5rem;display:block;}
  .editor-title-input{width:100%;font-family:var(--serif);font-size:clamp(1.5rem,3vw,2.25rem);font-weight:500;color:var(--ink);background:none;border:none;border-bottom:2px solid var(--ink-faint);padding:0.5rem 0 1rem;outline:none;margin-bottom:1.75rem;letter-spacing:-0.02em;transition:border-color 0.15s;}
  .editor-title-input:focus{border-bottom-color:var(--accent);}
  .editor-title-input::placeholder{color:var(--ink-faint);}
  .editor-excerpt-input{width:100%;font-family:var(--sans);font-size:1rem;color:var(--ink-mid);background:var(--paper-mid);border:1px solid var(--ink-faint);border-radius:6px;padding:0.75rem 1rem;outline:none;resize:vertical;min-height:80px;margin-bottom:1.75rem;line-height:1.6;transition:border-color 0.15s;}
  .editor-excerpt-input:focus{border-color:var(--accent);}
  .editor-excerpt-input::placeholder{color:var(--ink-light);}
  .editor-body-input{width:100%;font-family:var(--serif);font-size:1.0625rem;color:var(--ink);background:none;border:1px solid var(--ink-faint);border-radius:6px;padding:1.25rem;outline:none;resize:vertical;min-height:280px;line-height:1.85;transition:border-color 0.15s;}
  .editor-body-input:focus{border-color:var(--accent);}
  .editor-body-input::placeholder{color:var(--ink-light);}
  .editor-sidebar-heading{font-size:0.6875rem;letter-spacing:0.12em;text-transform:uppercase;font-weight:500;color:var(--ink-light);margin-bottom:1.25rem;padding-bottom:0.75rem;border-bottom:1px solid var(--ink-faint);}
  .editor-date-input{width:100%;font-family:var(--sans);font-size:0.9rem;color:var(--ink);background:var(--paper-mid);border:1px solid var(--ink-faint);border-radius:6px;padding:0.65rem 0.9rem;outline:none;margin-bottom:1.75rem;transition:border-color 0.15s;}
  .editor-date-input:focus{border-color:var(--accent);}
  .editor-tip{font-size:0.8rem;color:var(--ink-light);line-height:1.6;margin-bottom:1.5rem;background:var(--paper-mid);border-radius:6px;padding:0.75rem;}
  .publish-btn{width:100%;padding:0.85rem;background:var(--accent);color:white;border:none;border-radius:6px;font-family:var(--sans);font-size:0.9375rem;font-weight:500;cursor:pointer;transition:background 0.15s;margin-bottom:0.75rem;}
  .publish-btn:hover{background:#235840;}
  .draft-btn{width:100%;padding:0.75rem;background:none;color:var(--ink-mid);border:1px solid var(--ink-faint);border-radius:6px;font-family:var(--sans);font-size:0.875rem;cursor:pointer;transition:all 0.15s;}
  .draft-btn:hover{border-color:var(--ink-mid);color:var(--ink);}
  .editor-success{background:var(--accent-light);border:1px solid var(--accent);border-radius:6px;padding:0.75rem 1rem;font-size:0.875rem;color:var(--accent);margin-bottom:1rem;}
  .editor-error{background:#fee2e2;border:1px solid #fca5a5;border-radius:6px;padding:0.75rem 1rem;font-size:0.875rem;color:#dc2626;margin-bottom:1rem;}

  /* POST TYPE TOGGLE */
  .type-toggle{display:flex;gap:0;margin-bottom:2rem;border:1.5px solid var(--ink-faint);border-radius:6px;overflow:hidden;}
  .type-toggle-btn{flex:1;padding:0.6rem 0.5rem;font-family:var(--sans);font-size:0.8rem;font-weight:500;letter-spacing:0.05em;text-transform:uppercase;background:none;border:none;cursor:pointer;color:var(--ink-light);transition:all 0.15s;}
  .type-toggle-btn.active{background:var(--ink);color:white;}
  .type-toggle-btn:not(:last-child){border-right:1.5px solid var(--ink-faint);}

  /* TAG PICKER */
  .tag-picker{display:flex;flex-wrap:wrap;gap:0.5rem;margin-bottom:1.75rem;}
  .tag-pick-btn{font-family:var(--sans);font-size:0.75rem;letter-spacing:0.06em;text-transform:uppercase;font-weight:500;padding:4px 10px;border-radius:4px;border:1.5px solid var(--ink-faint);background:var(--paper-mid);color:var(--ink-light);cursor:pointer;transition:all 0.15s;}
  .tag-pick-btn:hover{border-color:var(--ink-mid);color:var(--ink-mid);}
  .tag-pick-btn.selected{background:var(--accent-light);border-color:var(--accent);color:var(--accent);}
  .tag-pick-none{font-size:0.8rem;color:var(--ink-light);font-style:italic;}

  /* IMAGE UPLOADER */
  .img-drop-zone{border:2px dashed var(--ink-faint);border-radius:8px;padding:2rem;text-align:center;cursor:pointer;transition:border-color 0.15s,background 0.15s;margin-bottom:1rem;}
  .img-drop-zone:hover,.img-drop-zone.drag{border-color:var(--accent);background:var(--accent-light);}
  .img-drop-zone input{display:none;}
  .img-drop-icon{font-size:2rem;margin-bottom:0.5rem;display:block;}
  .img-drop-label{font-size:0.875rem;color:var(--ink-mid);}
  .img-drop-sub{font-size:0.775rem;color:var(--ink-light);margin-top:0.25rem;}
  .img-previews{display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:0.5rem;margin-bottom:1.25rem;}
  .img-preview-wrap{position:relative;border-radius:6px;overflow:hidden;}
  .img-preview-wrap img{width:100%;height:90px;object-fit:cover;display:block;}
  .img-preview-remove{position:absolute;top:4px;right:4px;background:rgba(0,0,0,0.6);color:white;border:none;border-radius:50%;width:20px;height:20px;font-size:0.7rem;cursor:pointer;display:flex;align-items:center;justify-content:center;line-height:1;}
  .img-caption-input{width:100%;font-family:var(--serif);font-size:0.9375rem;color:var(--ink);background:var(--paper-mid);border:1px solid var(--ink-faint);border-radius:6px;padding:0.75rem 1rem;outline:none;resize:vertical;min-height:100px;line-height:1.7;margin-bottom:1.75rem;transition:border-color 0.15s;font-style:italic;}
  .img-caption-input:focus{border-color:var(--accent);}
  .img-caption-input::placeholder{color:var(--ink-light);}
  .img-upload-progress{font-size:0.8rem;color:var(--accent);margin-bottom:0.75rem;}

  /* TOPICS GRID */
  .topics-section{max-width:var(--wide);margin:0 auto;padding:3rem 2rem 5rem;border-top:1px solid var(--ink-faint);}
  .topics-section-heading{font-size:0.6875rem;letter-spacing:0.14em;text-transform:uppercase;font-weight:500;color:var(--ink-light);margin-bottom:2rem;}
  .topics-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:1rem;}
  .topic-card{background:var(--paper-mid);border:1px solid var(--paper-warm);border-radius:8px;padding:1.5rem 1.25rem;cursor:pointer;transition:border-color 0.15s,box-shadow 0.15s,transform 0.15s;}
  .topic-card:hover{border-color:var(--accent);box-shadow:0 4px 16px rgba(45,106,79,0.1);transform:translateY(-2px);}
  .topic-card-name{font-family:var(--serif);font-size:1.0625rem;font-weight:500;color:var(--ink);margin-bottom:0.4rem;}
  .topic-card-count{font-size:0.8rem;color:var(--ink-light);}
  .topic-card-arrow{font-size:0.9rem;color:var(--ink-faint);margin-top:1.25rem;display:block;transition:color 0.15s;}
  .topic-card:hover .topic-card-arrow{color:var(--accent);}

  /* TOPIC PAGE */
  .topic-page{max-width:var(--wide);margin:0 auto;padding:3.5rem 2rem 6rem;display:grid;grid-template-columns:1fr 300px;gap:5rem;}
  .topic-header{margin-bottom:2.5rem;padding-bottom:1.5rem;border-bottom:1px solid var(--ink-faint);}
  .topic-back{display:inline-flex;align-items:center;gap:0.5rem;font-size:0.8rem;color:var(--ink-light);background:none;border:none;cursor:pointer;margin-bottom:1.75rem;transition:color 0.15s;letter-spacing:0.08em;text-transform:uppercase;}
  .topic-back:hover{color:var(--ink);}
  .topic-page-label{font-size:0.75rem;letter-spacing:0.12em;text-transform:uppercase;color:var(--accent);font-weight:500;margin-bottom:0.625rem;display:block;}
  .topic-page-title{font-family:var(--serif);font-size:clamp(2rem,4vw,3rem);font-weight:500;color:var(--ink);letter-spacing:-0.02em;line-height:1.15;margin-bottom:0.75rem;}
  .topic-page-meta{font-size:0.875rem;color:var(--ink-light);}

  /* MODAL */
  .modal-overlay{position:fixed;inset:0;background:rgba(0,0,0,0.35);z-index:200;display:flex;align-items:center;justify-content:center;padding:1rem;}
  .modal{background:white;border-radius:12px;padding:2rem;max-width:380px;width:100%;text-align:center;}
  .modal-title{font-family:var(--serif);font-size:1.1rem;font-weight:500;color:var(--ink);margin-bottom:0.75rem;}
  .modal-body{font-size:0.875rem;color:var(--ink-mid);margin-bottom:1.5rem;line-height:1.6;}
  .modal-actions{display:flex;gap:0.75rem;}
  .modal-cancel{flex:1;padding:0.65rem;background:none;border:1px solid var(--ink-faint);border-radius:6px;font-size:0.875rem;color:var(--ink-mid);cursor:pointer;}
  .modal-confirm{flex:1;padding:0.65rem;background:#dc2626;border:none;border-radius:6px;font-size:0.875rem;font-weight:500;color:white;cursor:pointer;}

  /* FOOTER */
  .footer{border-top:1px solid var(--ink-faint);padding:2.5rem 2rem;}
  .footer-inner{max-width:var(--wide);margin:0 auto;display:flex;align-items:center;justify-content:space-between;}
  .footer-name{font-family:var(--serif);font-size:0.9rem;color:var(--ink-mid);}
  .footer-copy{font-size:0.8125rem;color:var(--ink-light);}
  .footer-links{display:flex;gap:1.5rem;}
  .footer-links button{font-size:0.8125rem;color:var(--ink-light);background:none;border:none;cursor:pointer;transition:color 0.15s;}
  .footer-links button:hover{color:var(--ink);}

  @media(max-width:768px){
    .hero{grid-template-columns:1fr;gap:2rem;}
    .hero-sidebar{padding-left:0;border-left:none;border-top:1px solid var(--ink-faint);padding-top:2rem;}
    .main,.article-wrap,.editor-page,.topic-page{grid-template-columns:1fr;}
    .footer-inner{flex-direction:column;gap:1rem;text-align:center;}
    .photo-gallery{grid-template-columns:1fr 1fr;}
    /* hide desktop nav buttons, show hamburger */
    .nav-desktop-btns{display:none;}
    .nav-hamburger{display:flex;}
    .nav-logo{font-size:1.05rem;max-width:55vw;}
  }
  @media(max-width:480px){
    .nav-logo{font-size:0.95rem;max-width:50vw;}
    .topics-grid{grid-template-columns:1fr 1fr;}
    .hero{padding:3rem 1.25rem 2.5rem;}
    .main{padding:2.5rem 1.25rem 4rem;}
    .article-wrap,.topic-page,.editor-page{padding:2rem 1.25rem 4rem;}
    .topics-section{padding:2rem 1.25rem 3rem;}
  }
`;

// ─── Icons ────────────────────────────────────────────────────────────────────
const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
    <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
    <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853"/>
    <path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05"/>
    <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 6.29C4.672 4.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
  </svg>
);

// ─── Lightbox ─────────────────────────────────────────────────────────────────
function Lightbox({ src, onClose }) {
  useEffect(()=>{ const h=(e)=>{ if(e.key==="Escape") onClose(); }; window.addEventListener("keydown",h); return()=>window.removeEventListener("keydown",h); },[onClose]);
  return (
    <div className="lightbox" onClick={onClose}>
      <button className="lightbox-close" onClick={onClose}>×</button>
      <img src={src} alt="" onClick={e=>e.stopPropagation()}/>
    </div>
  );
}

// ─── Image Uploader ───────────────────────────────────────────────────────────
function ImageUploader({ images, onChange, maxImages=10 }) {
  const [drag, setDrag] = useState(false);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef();

  async function handleFiles(files) {
    const arr = Array.from(files).filter(f=>f.type.startsWith("image/")).slice(0, maxImages - images.length);
    if(!arr.length) return;
    setLoading(true);
    try {
      const b64s = await Promise.all(arr.map(fileToBase64));
      onChange([...images, ...b64s]);
    } catch {}
    setLoading(false);
  }

  return (
    <div>
      {images.length > 0 && (
        <div className="img-previews">
          {images.map((src,i)=>(
            <div key={i} className="img-preview-wrap">
              <img src={src} alt=""/>
              <button className="img-preview-remove" onClick={()=>onChange(images.filter((_,j)=>j!==i))}>×</button>
            </div>
          ))}
        </div>
      )}
      {loading && <p className="img-upload-progress">Uploading…</p>}
      {images.length < maxImages && (
        <div className={`img-drop-zone${drag?" drag":""}`}
          onClick={()=>inputRef.current.click()}
          onDragOver={e=>{e.preventDefault();setDrag(true);}}
          onDragLeave={()=>setDrag(false)}
          onDrop={e=>{e.preventDefault();setDrag(false);handleFiles(e.dataTransfer.files);}}>
          <input ref={inputRef} type="file" accept="image/*" multiple onChange={e=>handleFiles(e.target.files)}/>
          <span className="img-drop-icon">📷</span>
          <p className="img-drop-label">Click or drag photos here</p>
          <p className="img-drop-sub">JPG, PNG, GIF, WEBP — up to {maxImages} photos</p>
        </div>
      )}
    </div>
  );
}

// ─── Tag Pills ────────────────────────────────────────────────────────────────
function TagPills({ tags=[], onTagClick }) {
  return (
    <div className="tag-list">
      {tags.map(t=>(
        <span key={t} className="tag" onClick={e=>{e.stopPropagation();onTagClick&&onTagClick(t);}}>{t}</span>
      ))}
    </div>
  );
}

// ─── Post Card ────────────────────────────────────────────────────────────────
function PostCard({ post, onOpen, onDelete, onTagClick }) {
  const hasImages = (post.images||[]).length > 0;
  const isPhotoOnly = post.postType==="photo" && !post.content;
  return (
    <article className="post-card" onClick={()=>onOpen(post)}>
      {onDelete && <button className="delete-post-btn" onClick={e=>{e.stopPropagation();onDelete(post);}}>✕ Delete</button>}
      <div className="post-card-top">
        <span className="post-date">{post.date}</span>
        <span className="post-sep">—</span>
        <span className="read-time">{post.readTime}</span>
        {post.postType==="photo" && <span className="post-type-badge">📷 Photo</span>}
      </div>
      <TagPills tags={post.tags||[]} onTagClick={onTagClick}/>
      {/* Show lead image for photo posts */}
      {hasImages && post.postType==="photo" && (
        post.images.length === 1
          ? <img className="card-thumb" src={post.images[0]} alt=""/>
          : <div className="card-thumb-grid">{post.images.slice(0,4).map((s,i)=><img key={i} src={s} alt=""/>)}</div>
      )}
      {/* For text+photo posts, show small thumb grid if images present */}
      {hasImages && post.postType==="text" && (
        <div className="card-thumb-grid">{post.images.slice(0,3).map((s,i)=><img key={i} src={s} alt=""/>)}</div>
      )}
      {post.title && <h2 className="post-title">{post.title}</h2>}
      <p className="post-excerpt">{post.excerpt}</p>
      <div className="post-footer">
        <button className="read-more-btn" style={{fontSize:"0.8125rem"}}>
          {post.postType==="photo" ? "View →" : "Read →"}
        </button>
      </div>
    </article>
  );
}

// ─── Login ────────────────────────────────────────────────────────────────────
// ─── Firebase config — fill in your values from Firebase Console ──────────────
// See README.md for setup instructions
const FIREBASE_CONFIG = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.VITE_FIREBASE_APP_ID,
};

// Lazy-load Firebase so it doesn't break if env vars aren't set yet
async function signInWithGoogle() {
  const { initializeApp, getApps } = await import("firebase/app");
  const { getAuth, signInWithPopup, GoogleAuthProvider } = await import("firebase/auth");
  if (!getApps().length) initializeApp(FIREBASE_CONFIG);
  const auth = getAuth();
  const provider = new GoogleAuthProvider();
  const result = await signInWithPopup(auth, provider);
  const u = result.user;
  return {
    name:     u.displayName || u.email,
    email:    u.email,
    initials: (u.displayName||u.email||"?")[0].toUpperCase(),
    photo:    u.photoURL || null,
    uid:      u.uid,
    provider: "google",
  };
}

async function signOutGoogle() {
  const { getApp } = await import("firebase/app");
  const { getAuth, signOut } = await import("firebase/auth");
  try { await signOut(getAuth(getApp())); } catch {}
}

function LoginScreen({ onLogin }) {
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");

  const configured = !!(
    import.meta.env.VITE_FIREBASE_API_KEY &&
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN
  );

  async function handleGoogle() {
    if (!configured) {
      setError("Firebase is not configured yet. See README.md for setup instructions.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const user = await signInWithGoogle();
      onLogin(user);
    } catch (err) {
      if (err.code === "auth/popup-closed-by-user") {
        setError("Sign-in cancelled.");
      } else if (err.code === "auth/unauthorized-domain") {
        setError("This domain isn't authorised in Firebase. Add it under Authentication → Settings → Authorised domains.");
      } else {
        setError(err.message || "Sign-in failed. Check your Firebase config.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">The YUNG Way Round</div>
        <p className="login-tagline">A personal corner of the internet</p>
        <div className="login-box">
          <h2 className="login-title">Welcome back</h2>
          <p className="login-sub">Sign in with your Google account to write and manage your blog.</p>
          {!configured && (
            <div style={{background:"#fffbeb",border:"1px solid #f59e0b",borderRadius:6,padding:"0.75rem 1rem",marginBottom:"1rem",fontSize:"0.8125rem",color:"#92400e",lineHeight:1.6}}>
              <strong>Setup required:</strong> Add your Firebase credentials to a <code>.env.local</code> file. See <strong>README.md</strong> for step-by-step instructions.
            </div>
          )}
          {error && (
            <div style={{background:"#fee2e2",border:"1px solid #fca5a5",borderRadius:6,padding:"0.75rem 1rem",marginBottom:"1rem",fontSize:"0.8125rem",color:"#dc2626",lineHeight:1.6}}>
              {error}
            </div>
          )}
          <button className="google-btn" onClick={handleGoogle} disabled={loading}>
            <GoogleIcon/>{loading ? "Signing in…" : "Continue with Google"}
          </button>
          <p className="login-note">Only you can sign in. Your posts are saved to your account.</p>
        </div>
      </div>
    </div>
  );
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────
function Sidebar({ user, categories, setCategories, onTopicClick, posts, readOnly=false }) {
  const [newTopic, setNewTopic] = useState("");
  const [error, setError] = useState("");
  const counts = categories.reduce((acc,cat)=>{ acc[cat]=posts.filter(p=>(p.tags||[]).includes(cat)).length; return acc; },{});
  const recent = [...posts].sort((a,b)=>b.dateISO.localeCompare(a.dateISO)).slice(0,3);
  function handleAdd() {
    const t=newTopic.trim(); if(!t){setError("Please enter a topic name.");return;}
    const f=t.charAt(0).toUpperCase()+t.slice(1);
    if(categories.map(c=>c.toLowerCase()).includes(f.toLowerCase())){setError("Already exists.");return;}
    setCategories(prev=>[...prev,f]); setNewTopic(""); setError("");
  }
  return (
    <aside>
      <div className="sidebar-section">
        <p className="sidebar-heading">About</p>
        <div className="s-avatar">{user?.photo?<img src={user.photo} alt={user.name}/>:user?.initials||"✦"}</div>
        <p className="about-text">{readOnly?"A personal blog.":(user?.provider==="google"?`Signed in as ${user.name}.`:"Personal corner of the internet.")} Writing about wine, golf, tech, life, and everything in between.</p>
        <p className="about-text" style={{fontSize:"0.85rem"}}>Based in West Covina, California.</p>
      </div>
      <div className="sidebar-section">
        <p className="sidebar-heading">Topics</p>
        <ul className="category-list">
          {categories.map(cat=>(
            <li key={cat}>
              <span className="cat-name" onClick={()=>onTopicClick(cat)}>{cat}</span>
              <div className="cat-right">
                <span className="category-count">{counts[cat]||0}</span>
                {!readOnly && <button className="remove-cat-btn" onClick={()=>setCategories(prev=>prev.filter(c=>c!==cat))}>✕</button>}
              </div>
            </li>
          ))}
        </ul>
        {!readOnly && (<>
          <div className="add-topic-row">
            <input className="add-topic-input" type="text" placeholder="New topic…" value={newTopic}
              onChange={e=>{setNewTopic(e.target.value);setError("");}} onKeyDown={e=>e.key==="Enter"&&handleAdd()} maxLength={32}/>
            <button className="add-topic-btn" onClick={handleAdd}>Add</button>
          </div>
          {error && <p className="add-topic-error">{error}</p>}
        </>)}
      </div>
      <div className="sidebar-section">
        <p className="sidebar-heading">Recent</p>
        {recent.length===0
          ? <p style={{fontSize:"0.875rem",color:"var(--ink-light)",fontStyle:"italic"}}>No posts yet.</p>
          : recent.map(post=>(
            <div key={post.id} className="recent-post">
              <p className="recent-post-title">{post.title||"(Photo post)"}</p>
              <p className="recent-post-date">{(post.tags||[]).join(", ")} · {post.date}</p>
            </div>
          ))}
      </div>
    </aside>
  );
}

// ─── Tag Picker ───────────────────────────────────────────────────────────────
function TagPicker({ categories, selected, onChange }) {
  function toggle(cat) { onChange(selected.includes(cat)?selected.filter(c=>c!==cat):[...selected,cat]); }
  return (
    <div>
      <div className="tag-picker">
        {categories.map(cat=>(
          <button key={cat} className={`tag-pick-btn${selected.includes(cat)?" selected":""}`} onClick={()=>toggle(cat)}>{cat}</button>
        ))}
      </div>
      {selected.length===0 && <p className="tag-pick-none">Select at least one topic.</p>}
    </div>
  );
}

// ─── Editor ───────────────────────────────────────────────────────────────────
function Editor({ categories, setPosts, onBack, editPost }) {
  const today = new Date().toISOString().split("T")[0];
  const [postType, setPostType] = useState(editPost?.postType||"text");
  const [title,    setTitle]    = useState(editPost?.title   ||"");
  const [excerpt,  setExcerpt]  = useState(editPost?.excerpt ||"");
  const [content,  setContent]  = useState(editPost?.content ||"");
  const [caption,  setCaption]  = useState(editPost?.caption ||"");
  const [images,   setImages]   = useState(editPost?.images  ||[]);
  const [tags,     setTags]     = useState(editPost?.tags    ||[]);
  const [date,     setDate]     = useState(editPost?.dateISO ||today);
  const [msg,      setMsg]      = useState(null);

  function handlePublish() {
    if(!title.trim()&&postType==="text"){setMsg({type:"error",text:"Please add a title."});return;}
    if(!content.trim()&&postType==="text"){setMsg({type:"error",text:"Please write some content."});return;}
    if(postType==="photo"&&images.length===0){setMsg({type:"error",text:"Please add at least one photo."});return;}
    if(tags.length===0){setMsg({type:"error",text:"Select at least one topic."});return;}

    const autoExcerpt = postType==="photo"
      ? (caption.trim().slice(0,160)||(title.trim().slice(0,160))||"A photo post.")
      : (excerpt.trim()||content.trim().split(/\n\n/)[0].slice(0,160)+"…");

    const post = {
      id: editPost?.id||`post-${Date.now()}`,
      postType,
      title: title.trim(),
      excerpt: autoExcerpt,
      content: postType==="text"?content.trim():"",
      caption: caption.trim(),
      images,
      tags,
      date: formatDate(date),
      dateISO: date,
      readTime: postType==="text"?estimateReadTime(content):`${images.length} photo${images.length!==1?"s":""}`,
    };
    if(editPost) setPosts(prev=>prev.map(p=>p.id===editPost.id?post:p));
    else setPosts(prev=>[post,...prev]);
    setMsg({type:"success",text:editPost?"Post updated!":"Post published!"});
    setTimeout(()=>onBack(), 900);
  }

  return (
    <div className="editor-page">
      <div>
        <button className="editor-back" onClick={onBack}>← Back</button>

        {/* Post type toggle */}
        {!editPost && (
          <>
            <span className="editor-label">Post type</span>
            <div className="type-toggle" style={{marginBottom:"2rem"}}>
              <button className={`type-toggle-btn${postType==="text"?" active":""}`} onClick={()=>setPostType("text")}>✏️ Text</button>
              <button className={`type-toggle-btn${postType==="photo"?" active":""}`} onClick={()=>setPostType("photo")}>📷 Photo</button>
              <button className={`type-toggle-btn${postType==="both"?" active":""}`} onClick={()=>setPostType("both")}>✏️+📷 Both</button>
            </div>
          </>
        )}

        {/* Title — optional for photo-only */}
        <span className="editor-label">Title {postType==="photo"&&<span style={{fontWeight:300,textTransform:"none",letterSpacing:0}}>(optional)</span>}</span>
        <input className="editor-title-input" type="text" placeholder={postType==="photo"?"Give this photo post a title (optional)…":"Your post title…"}
          value={title} onChange={e=>setTitle(e.target.value)}/>

        {/* Photos */}
        {(postType==="photo"||postType==="both") && (
          <>
            <span className="editor-label">Photos</span>
            <ImageUploader images={images} onChange={setImages}/>
            <span className="editor-label" style={{marginTop:"0.75rem"}}>Caption / description</span>
            <textarea className="img-caption-input" placeholder="Write a caption or description for these photos…"
              value={caption} onChange={e=>setCaption(e.target.value)}/>
          </>
        )}

        {/* Text content */}
        {(postType==="text"||postType==="both") && (
          <>
            {postType==="both" && <span className="editor-label">Written content</span>}
            {postType==="text" && <>
              <span className="editor-label">Excerpt <span style={{fontWeight:300,textTransform:"none",letterSpacing:0}}>(optional)</span></span>
              <textarea className="editor-excerpt-input" placeholder="A short description shown on the home page…"
                value={excerpt} onChange={e=>setExcerpt(e.target.value)}/>
            </>}
            <span className="editor-label">{postType==="both"?"Entry text":"Content"}</span>
            <textarea className="editor-body-input" placeholder={"Write your post here…\n\nSupports **bold** and *italic* formatting."}
              value={content} onChange={e=>setContent(e.target.value)}/>
          </>
        )}
      </div>

      <div>
        <p className="editor-sidebar-heading">Publish settings</p>
        {msg && <div className={msg.type==="success"?"editor-success":"editor-error"}>{msg.text}</div>}
        <span className="editor-label">Topics <span style={{fontWeight:300,textTransform:"none",letterSpacing:0}}>(select all that apply)</span></span>
        <TagPicker categories={categories} selected={tags} onChange={setTags}/>
        <span className="editor-label">Date</span>
        <input className="editor-date-input" type="date" value={date} onChange={e=>setDate(e.target.value)}/>
        <div className="editor-tip">
          {postType==="photo"?"Add up to 10 photos. A caption is optional but adds context.":
           postType==="both"?"Combine photos and written content in one entry. Use **bold** and *italic* in text.":
           "Use **bold** and *italic* in your content for formatting."}
        </div>
        <button className="publish-btn" onClick={handlePublish}>{editPost?"Update post":"Publish post"}</button>
        <button className="draft-btn" onClick={onBack}>Cancel</button>
      </div>
    </div>
  );
}

// ─── Delete Modal ─────────────────────────────────────────────────────────────
function DeleteModal({ post, onConfirm, onCancel }) {
  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal" onClick={e=>e.stopPropagation()}>
        <div className="modal-title">Delete this post?</div>
        <div className="modal-body">"{post.title||"This photo post"}" will be permanently removed.</div>
        <div className="modal-actions">
          <button className="modal-cancel" onClick={onCancel}>Cancel</button>
          <button className="modal-confirm" onClick={onConfirm}>Delete</button>
        </div>
      </div>
    </div>
  );
}

// ─── Article / Photo View ─────────────────────────────────────────────────────
function ArticleView({ post, onBack, onEdit, onDelete, readOnly, onTagClick }) {
  const [lightbox, setLightbox] = useState(null);
  const hasImages = (post.images||[]).length > 0;
  const isPhotoOnly = post.postType==="photo" || post.postType==="both";

  return (
    <div className="article-wrap">
      <article>
        <button className="article-back" onClick={onBack}>← All posts</button>
        <div className="article-meta">
          <span className="post-date">{post.date}</span>
          <span style={{color:"var(--ink-faint)"}}>·</span>
          <span className="read-time">{post.readTime}</span>
          {post.postType==="photo"&&<span className="post-type-badge">📷 Photo</span>}
          {post.postType==="both"&&<span className="post-type-badge">✏️+📷</span>}
        </div>
        <TagPills tags={post.tags||[]} onTagClick={onTagClick}/>
        {post.title && <h1 className="article-title">{post.title}</h1>}
        <div className="article-divider"/>

        {/* Photo layout */}
        {hasImages && (
          <>
            {post.images.length===1
              ? <img className="photo-post-hero" src={post.images[0]} alt="" onClick={()=>setLightbox(post.images[0])}/>
              : <div className="photo-gallery">
                  {post.images.map((src,i)=>(
                    <img key={i} src={src} alt="" onClick={()=>setLightbox(src)}/>
                  ))}
                </div>
            }
            {post.caption && <p className="photo-caption">{post.caption}</p>}
          </>
        )}

        {/* Text body */}
        {post.content && (
          <div className="article-body">{parseMarkdown(post.content)}</div>
        )}

        {!readOnly && (
          <div className="article-actions">
            <button className="nav-btn" onClick={onEdit}>Edit post</button>
            <button className="nav-btn" style={{color:"#dc2626",borderColor:"#fca5a5"}} onClick={onDelete}>Delete post</button>
          </div>
        )}
      </article>

      {lightbox && <Lightbox src={lightbox} onClose={()=>setLightbox(null)}/>}
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function Blog() {
  const readOnly = isPublicMode();
  const [user,         setUser]        = useState(readOnly?{name:"Guest",initials:"G",provider:"public"}:null);
  const [posts,        setPosts]       = useState([]);
  const [categories,   setCategories]  = useState([...DEFAULT_CATEGORIES]);
  const [page,         setPage]        = useState("home");
  const [activePost,   setActivePost]  = useState(null);
  const [activeFilter, setActiveFilter]= useState("All");
  const [activeTopic,  setActiveTopic] = useState(null);
  const [editTarget,   setEditTarget]  = useState(null);
  const [deleteTarget, setDeleteTarget]= useState(null);
  const [storageReady, setStorageReady]= useState(false);
  const [copied,       setCopied]      = useState(false);
  const [menuOpen,     setMenuOpen]    = useState(false);

  useEffect(()=>{
    if(!user) return;
    async function load() {
      try {
        const [pRes,cRes] = await Promise.all([window.storage.get("blog:posts"),window.storage.get("blog:categories")]);
        const raw = pRes?.value ? JSON.parse(pRes.value) : [...SEED_POSTS];
        const migrated = raw.map(p=>({...p, tags:p.tags||(p.category?[p.category]:[]), images:p.images||[], postType:p.postType||"text"}));
        setPosts(migrated);
        if(cRes?.value) setCategories(JSON.parse(cRes.value));
        else setCategories([...DEFAULT_CATEGORIES]);
      } catch { setPosts([...SEED_POSTS]); setCategories([...DEFAULT_CATEGORIES]); }
      setStorageReady(true);
    }
    load();
  },[user]);

  useEffect(()=>{ if(!user||!storageReady||readOnly)return; window.storage.set("blog:posts",JSON.stringify(posts)).catch(()=>{}); },[posts,user,storageReady]);
  useEffect(()=>{ if(!user||!storageReady||readOnly)return; window.storage.set("blog:categories",JSON.stringify(categories)).catch(()=>{}); },[categories,user,storageReady]);

  function logout() {
    signOutGoogle();
    setUser(null); setPage("home"); setActiveFilter("All");
    setPosts([]); setCategories([...DEFAULT_CATEGORIES]); setStorageReady(false);
  }
  function openPost(post)  { setActivePost(post); setPage("post"); window.scrollTo(0,0); }
  function openTopic(cat)  { setActiveTopic(cat); setPage("topic"); window.scrollTo(0,0); }
  function goHome()        { setActiveTopic(null); setActiveFilter("All"); setPage("home"); setMenuOpen(false); }
  function confirmDelete() { setPosts(prev=>prev.filter(p=>p.id!==deleteTarget.id)); if(activePost?.id===deleteTarget.id)setPage("home"); setDeleteTarget(null); }
  function copyShareLink() { try{navigator.clipboard.writeText(getShareUrl());}catch{} setCopied(true); setTimeout(()=>setCopied(false),2000); }

  if(!user) return(<><style>{styles}</style><LoginScreen onLogin={setUser}/></>);
  if(!storageReady) return(<><style>{styles}</style><div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",color:"var(--ink-light)",fontFamily:"var(--serif)",fontStyle:"italic"}}>Loading your blog…</div></>);

  const sorted   = [...posts].sort((a,b)=>b.dateISO.localeCompare(a.dateISO));
  const featured = sorted[0];
  const filtered = activeFilter==="All" ? sorted : sorted.filter(p=>(p.tags||[]).includes(activeFilter));
  const sidebarProps = { user, categories, setCategories, onTopicClick:openTopic, posts:sorted, readOnly };

  return (
    <>
      <style>{styles}</style>
      {!readOnly && deleteTarget && <DeleteModal post={deleteTarget} onConfirm={confirmDelete} onCancel={()=>setDeleteTarget(null)}/>}

      {readOnly && <div className="public-banner">You're viewing a read-only version of this blog.</div>}

      <nav className="nav" style={{position:"sticky",top:0,zIndex:100}}>
        <div className="nav-inner">
          <button className="nav-logo" onClick={()=>{goHome();setMenuOpen(false);}}>The YUNG Way Round</button>
          <div className="nav-right">
            {/* Desktop buttons — hidden on mobile */}
            {!readOnly && (
              <div className="nav-desktop-btns">
                <div className="nav-user">
                  <div className="nav-avatar">{user.photo?<img src={user.photo} alt={user.name}/>:user.initials}</div>
                  <span style={{fontSize:"0.8125rem",color:"var(--ink-mid)"}}>{user.name}</span>
                </div>
                <button className="nav-btn primary" onClick={()=>{setEditTarget(null);setPage("editor");}}>+ New Post</button>
                <button className={`share-btn${copied?" copied":""}`} onClick={copyShareLink}>{copied?"✓ Copied!":"⬆ Share"}</button>
                <button className="nav-btn" onClick={logout}>Sign out</button>
              </div>
            )}
            {/* Hamburger — visible on mobile only */}
            {!readOnly && (
              <button className={`nav-hamburger${menuOpen?" open":""}`} onClick={()=>setMenuOpen(o=>!o)} aria-label="Menu">
                <span/><span/><span/>
              </button>
            )}
          </div>
        </div>
        {/* Mobile dropdown */}
        {!readOnly && (
          <div className={`nav-mobile-menu${menuOpen?" open":""}`}>
            <div className="nav-mobile-user">
              <div className="nav-avatar" style={{width:38,height:38,fontSize:"0.875rem"}}>
                {user.photo?<img src={user.photo} alt={user.name}/>:user.initials}
              </div>
              <div className="nav-mobile-user-info">
                <span className="nav-mobile-user-name">{user.name}</span>
                <span className="nav-mobile-user-role">Author</span>
              </div>
            </div>
            <button className="nav-mobile-btn primary" onClick={()=>{setEditTarget(null);setPage("editor");setMenuOpen(false);}}>
              ✏️ New Post
            </button>
            <button className={`nav-mobile-btn${copied?" nav-mobile-btn":""}`}
              style={copied?{color:"var(--accent)",borderColor:"var(--accent)",background:"var(--accent-light)"}:{}}
              onClick={()=>{copyShareLink();setMenuOpen(false);}}>
              {copied?"✓ Link copied!":"⬆ Share blog"}
            </button>
            <button className="nav-mobile-btn danger" onClick={()=>{logout();setMenuOpen(false);}}>
              Sign out
            </button>
          </div>
        )}
      </nav>

      {page==="editor" && <Editor categories={categories} setPosts={setPosts} onBack={goHome} editPost={editTarget}/>}

      {page==="home" && (
        <>
          {featured ? (
            <section className="hero">
              <div>
                <span className="hero-label">Latest</span>
                {/* Show lead image in hero for photo posts */}
                {(featured.images||[]).length>0 && (
                  <img className="hero-img" src={featured.images[0]} alt="" onClick={()=>openPost(featured)}/>
                )}
                {featured.title && <h1 className="hero-title" onClick={()=>openPost(featured)}>{featured.title}</h1>}
                <TagPills tags={featured.tags||[]} onTagClick={openTopic}/>
                <p className="hero-excerpt">{featured.excerpt}</p>
                <div className="hero-meta">
                  <span style={{color:"var(--ink-mid)",fontWeight:500}}>{featured.date}</span>
                  <span style={{color:"var(--ink-faint)"}}>·</span>
                  <span style={{color:"var(--ink-light)"}}>{featured.readTime}</span>
                </div>
                <div style={{marginTop:"1.5rem",display:"flex",gap:"1rem",flexWrap:"wrap"}}>
                  <button className="read-more-btn" onClick={()=>openPost(featured)}>{featured.postType==="photo"?"View photos →":"Read essay →"}</button>
                  {!readOnly && <button className="read-more-btn" style={{color:"var(--ink-light)"}} onClick={()=>{setEditTarget(featured);setPage("editor");}}>Edit</button>}
                </div>
              </div>
              <div className="hero-sidebar">
                <span className="hero-sidebar-title">Recent posts</span>
                {sorted.slice(1,4).map(post=>(
                  <div key={post.id} className="recent-post" onClick={()=>openPost(post)}>
                    <p className="recent-post-title">{post.title||(post.postType==="photo"?"📷 Photo post":post.excerpt?.slice(0,50)+"…")}</p>
                    <p className="recent-post-date">{(post.tags||[]).join(", ")} · {post.date}</p>
                  </div>
                ))}
                {sorted.length<=1 && <p style={{fontSize:"0.875rem",color:"var(--ink-light)",fontStyle:"italic"}}>More posts will appear here.</p>}
              </div>
            </section>
          ) : (
            <div style={{maxWidth:"var(--wide)",margin:"0 auto",padding:"6rem 2rem 4rem",borderBottom:"1px solid var(--ink-faint)"}}>
              <h1 style={{fontFamily:"var(--serif)",fontSize:"clamp(2rem,4vw,3rem)",fontWeight:500,color:"var(--ink)",marginBottom:"1rem"}}>The YUNG Way Round</h1>
              <p style={{color:"var(--ink-light)",fontSize:"1.05rem",marginBottom:"2rem"}}>{readOnly?"No posts yet.":"Your blog is empty. Write your first post."}</p>
              {!readOnly && <button className="read-more-btn" onClick={()=>{setEditTarget(null);setPage("editor");}}>Write something →</button>}
            </div>
          )}

          <main className="main">
            <div>
              <div className="posts-header">
                <div className="filter-tabs">
                  {["All",...categories].map(cat=>(
                    <button key={cat} className={`filter-tab${activeFilter===cat?" active":""}`} onClick={()=>setActiveFilter(cat)}>{cat}</button>
                  ))}
                </div>
                <span className="posts-count">{filtered.length} post{filtered.length!==1?"s":""}</span>
              </div>
              {filtered.length===0
                ? <p className="empty-state">No posts tagged "{activeFilter}" yet. Start writing.</p>
                : filtered.map(post=>(
                  <PostCard key={post.id} post={post} onOpen={openPost} onDelete={readOnly?null:setDeleteTarget} onTagClick={openTopic}/>
                ))
              }
            </div>
            <Sidebar {...sidebarProps}/>
          </main>

          <div className="topics-section">
            <p className="topics-section-heading">Browse by topic</p>
            <div className="topics-grid">
              {categories.map(cat=>{
                const count=sorted.filter(p=>(p.tags||[]).includes(cat)).length;
                return(
                  <div key={cat} className="topic-card" onClick={()=>openTopic(cat)}>
                    <div className="topic-card-name">{cat}</div>
                    <div className="topic-card-count">{count} {count===1?"entry":"entries"}</div>
                    <span className="topic-card-arrow">→</span>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {page==="topic" && activeTopic && (()=>{
        const topicPosts=sorted.filter(p=>(p.tags||[]).includes(activeTopic));
        return(
          <div className="topic-page">
            <div>
              <button className="topic-back" onClick={goHome}>← All topics</button>
              <div className="topic-header">
                <span className="topic-page-label">Topic</span>
                <h1 className="topic-page-title">{activeTopic}</h1>
                <p className="topic-page-meta">{topicPosts.length} {topicPosts.length===1?"entry":"entries"}</p>
              </div>
              {topicPosts.length===0 ? (
                <div>
                  <p className="empty-state">No posts tagged "{activeTopic}" yet.</p>
                  {!readOnly&&<button className="read-more-btn" style={{marginTop:"1rem"}} onClick={()=>{setEditTarget(null);setPage("editor");}}>Write the first one →</button>}
                </div>
              ) : topicPosts.map(post=>(
                <PostCard key={post.id} post={post} onOpen={openPost} onDelete={readOnly?null:setDeleteTarget} onTagClick={openTopic}/>
              ))}
            </div>
            <Sidebar {...sidebarProps}/>
          </div>
        );
      })()}

      {page==="post" && activePost && (
        <>
          <ArticleView
            post={activePost}
            onBack={goHome}
            onEdit={()=>{setEditTarget(activePost);setPage("editor");}}
            onDelete={()=>setDeleteTarget(activePost)}
            readOnly={readOnly}
            onTagClick={openTopic}
          />
          <div style={{maxWidth:"var(--wide)",margin:"0 auto",padding:"0 2rem 6rem",display:"grid",gridTemplateColumns:"1fr 300px",gap:"5rem"}}>
            <div/>
            <Sidebar {...sidebarProps}/>
          </div>
        </>
      )}

      <footer className="footer">
        <div className="footer-inner">
          <span className="footer-name">The YUNG Way Round</span>
          <div className="footer-links">{["Twitter","Instagram","RSS"].map(l=><button key={l}>{l}</button>)}</div>
          <span className="footer-copy">© 2026</span>
        </div>
      </footer>
    </>
  );
}
